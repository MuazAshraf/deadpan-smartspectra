const { SmartSpectraSDK, CameraSelection, MetricType, ValidationCode, ProcessingStatus } = require('@smartspectra/node-sdk')
const { decodeMetrics, presage } = require('@smartspectra/node-sdk/messages')
const { HAPPY } = presage.smartspectra.ExpressionType

// Scale lip width by the outer eye span so moving closer doesn't look like a grin.
function mouthWidth(mesh) {
  if (!mesh?.stable || mesh.reset || mesh.value.length < 468) return
  const gap = (i,j) => {
    const a = mesh.value[i], b = mesh.value[j]
    return Math.hypot(a.x-b.x, a.y-b.y)
  }
  const ratio = gap(61,291) / gap(33,263)
  if (ratio > .15 && ratio < .95) return ratio
}

// How far the nose sits from the midpoint of the eyes. It shifts when the head turns.
function headTurn(mesh) {
  if (!mesh?.stable || mesh.value.length < 468) return
  const [nose, a, b] = [1, 33, 263].map(i => mesh.value[i])
  const span = Math.hypot(a.x-b.x, a.y-b.y)
  if (span > 0) return (nose.x - (a.x+b.x)/2) / span
}

function watch(sdk, send) {
  let valid = false
  let blink = false
  let last = 0
  sdk.on('validationStatus', (code, _time, hint) => {
    valid = code === ValidationCode.kOk || code === ValidationCode.kChestNotVisible
    if (code === ValidationCode.kTooDark) send({ hint: 'Face a light source. Avoid a bright window behind you.' })
    else if (!valid) send({ hint: hint || 'Face the camera in good light, with only you in frame.' })
  })
  sdk.on('metrics', buffer => {
    if (!valid) return
    const face = decodeMetrics(buffer).face
    // Packets can carry a blink without an expression. Keep it for the next frame sent.
    blink ||= Boolean(face?.blinking?.some(b => b.detected))
    const frame = face?.expression?.at(-1)
    if (!frame) return
    const time = Number(frame.timestamp) / 1000
    if (!Number.isFinite(time) || time <= last) return
    last = time
    const value = frame.scores.find(s => s.type === HAPPY)?.confidence
    if (!frame.stable || !(value >= 0 && value <= 100)) {
      send({ hint: 'Waiting for a stable expression. Look straight ahead.' })
      return
    }
    const mesh = face.landmarks?.at(-1)
    const current = Math.abs(Number(mesh?.timestamp)/1000 - time) <= 100
    const message = { time, value }
    const width = current ? mouthWidth(mesh) : undefined
    const turn = current ? headTurn(mesh) : undefined
    if (width !== undefined) message.width = width
    if (turn !== undefined) message.turn = turn
    if (face.talking?.at(-1)?.detected) message.talking = true
    if (blink) message.blink = true
    blink = false
    send(message)
  })
}

function openCamera(apiKey, send, fail) {
  const sdk = new SmartSpectraSDK({
    apiKey, enableTelemetry: false, requestedMetrics: [MetricType.EXPRESSIONS, MetricType.FACE_LANDMARKS, MetricType.BLINKING, MetricType.TALKING]
  })
  watch(sdk, send)
  sdk.on('error', fail)
  sdk.on('processingStatus', status => {
    if (status === ProcessingStatus.kError) fail()
  })
  sdk.useCamera(CameraSelection.default)
  return sdk
}

module.exports = { openCamera, watch }
