import { EventEmitter } from 'node:events'
import assert from 'node:assert/strict'
import test from 'node:test'
import { ValidationCode } from '@smartspectra/node-sdk'
import { Metrics, presage } from '@smartspectra/node-sdk/messages'
import { watch } from '../camera.cjs'

function observation(timestamp, stable = true, confidence = 72) {
  const scores = [{ type:presage.smartspectra.ExpressionType.HAPPY, confidence }]
  return Metrics.encode({ face:{ expression:[{stable,timestamp,scores}] } }).finish()
}

test('real SDK protobufs yield only fresh, stable HAPPY readings from a valid face', () => {
  const sdk = new EventEmitter()
  const messages = []
  watch(sdk, m => messages.push(m))
  sdk.emit('metrics',observation(1000))
  sdk.emit('validationStatus',ValidationCode.kOk)
  sdk.emit('metrics',observation(2000))
  sdk.emit('metrics',observation(2000))
  sdk.emit('metrics',observation(1000))
  sdk.emit('metrics',observation(3000,false))
  sdk.emit('metrics',observation(4000,true,101))
  sdk.emit('validationStatus',ValidationCode.kMultipleFacesFound,5000,'One face only')
  sdk.emit('metrics',observation(6000))
  sdk.emit('validationStatus',ValidationCode.kOk)
  sdk.emit('metrics',observation(7000,true,0))
  assert.deepEqual(messages.filter(m => !m.hint),[{time:2,value:72},{time:7,value:0}])
  assert.equal(messages.filter(m => m.hint).length,3)
})

test('the camera sends a scale-independent width without coordinates and drops stale meshes', () => {
  const sdk = new EventEmitter()
  const frames = []
  watch(sdk, frame => frames.push(frame))
  sdk.emit('validationStatus',ValidationCode.kOk)
  const points = Array.from({length:478},()=>({x:0,y:0}))
  points[263].x = 100
  points[291].x = 40
  points[1].x = 60
  for (const timestamp of [1000000,1500000]) {
    const expression = Metrics.decode(observation(timestamp)).face.expression
    const landmarks = [{timestamp:1000000,stable:true,value:points}]
    sdk.emit('metrics',Metrics.encode({face:{expression, landmarks}}).finish())
  }
  assert.deepEqual(frames,[{time:1000,value:72,width:.4,turn:.1},{time:1500,value:72}])
})

test('blinks survive packets without an expression, and talking passes through once', () => {
  const sdk = new EventEmitter()
  const frames = []
  watch(sdk, frame => frames.push(frame))
  sdk.emit('validationStatus',ValidationCode.kOk)
  const seen = [{detected:true,stable:true,timestamp:900000}]
  sdk.emit('metrics',Metrics.encode({face:{blinking:seen}}).finish())
  const expression = Metrics.decode(observation(1000000)).face.expression
  sdk.emit('metrics',Metrics.encode({face:{expression,talking:seen}}).finish())
  sdk.emit('metrics',observation(2000000))
  assert.deepEqual(frames,[{time:1000,value:72,talking:true,blink:true},{time:2000,value:72}])
})
