// Only authored material may cross the network. The renderer supplies two catalogue IDs.
async function improv(key, first, second, signal, request = fetch) {
  const { material } = await import('./src/material.js')
  if (!key || !Object.hasOwn(material, first) || !Object.hasOwn(material, second)) return
  const post = async (route, body) => {
    const response = await request('https://api.openai.com/v1/' + route, {
      method: 'POST', signal,
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
    if (!response.ok) throw new Error('Improv unavailable (' + response.status + ')')
    return response
  }
  const reply = await post('chat/completions', {
    model: 'gpt-4.1-mini', store: false, max_completion_tokens: 60,
    messages: [
      { role: 'system', content: 'You are the offstage manager of a British comedy club. Milo, a cat, just told two jokes. Interrupt over the PA with ONE dry, unexpected fictional announcement that connects a specific object from each joke. 8 to 16 words. Land on a surprising concrete detail. No introductions, stage directions, quotation marks, labels, emojis or hashtags. Family friendly. Never address or describe the audience, people or their traits.' },
      { role: 'user', content: 'My cat opened a bakery. My car failed its inspection.' },
      { role: 'assistant', content: 'Milo, the mechanic says a croissant does not count as a spare tyre.' },
      { role: 'user', content: 'Milo adopted a goldfish. The council installed parking meters.' },
      { role: 'assistant', content: 'Milo, the council has clamped your fishbowl. Apparently it was double parked.' },
      { role: 'user', content: [material[first][0], material[first][1], material[second][0]].join('\n') }
    ]
  })
  const text = (await reply.json()).choices?.[0]?.message?.content?.trim()
  if (!text || text.length > 118 || text.length < 15 || /[\n<>\[\]#@]|https?:/i.test(text)) return
  const voice = await post('audio/speech', {
    model: 'gpt-4o-mini-tts', voice: 'coral', input: text,
    instructions: 'Speak as a crisp British theatre manager over a PA. Dryly serious, brisk with a tiny pause before the final words.'
  })
  const bytes = new Uint8Array(await voice.arrayBuffer())
  if (bytes.length < 1000 || bytes.length > 350000) return
  return { text, bytes }
}

module.exports = { improv }
