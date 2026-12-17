// Each premise has an opener, an immediate tag and a delayed callback.
export const material = {
  therapy: [
    "I lasted eleven seconds as a therapy cat. A man said, ‘Everyone I love leaves me.’ ... Then someone opened a tin.",
    "In my defence, he said everyone. I thought we’d agreed.",
    "I went back to apologise. He’d got a dog. So apparently we’re both doing it."
  ],
  camera: [
    "My human put a camera in the kitchen to find out which cat steals the chicken. ... I’m an only child.",
    "He watched me do it live from work. At that point it’s a cooking show.",
    "He’s put a second camera in. Tomorrow we’re doing the chicken from two angles."
  ],
  mum: [
    "Mum rang. ‘I’m not going to pressure you to get married.’ ... Then she put somebody else’s mum on the phone.",
    "I said, ‘Is the girl there?’ ... ‘No, she doesn’t know either.’",
    "The wedding’s off. Our mothers met for coffee and decided they could both do better."
  ],
  vet: [
    "The vet asked, ‘Does he bite?’ My human said, ‘No.’ ... I’ve never felt so supported in a lie.",
    "She was wearing two oven gloves when she said it.",
    "The vet’s left a review. One star. Typed it with his other hand."
  ],
  box: [
    "I ordered a luxury cat bed. It came in a box. So now I’ve got a guest bed.",
    "The box has a skylight. I did that with my teeth.",
    "You’re welcome to stay over. Bring a smaller box. I’m a light sleeper."
  ],
  gym: [
    "My gym rang to ask why I stopped coming. I said, ‘How did you get this number?’",
    "They said, ‘It’s on your missing poster.’",
    "I’ve hit my fitness goal. The gym has stopped chasing me."
  ],
  dog: [
    "A dog applied to open for me tonight. Very talented. Did the whole set sitting down.",
    "He got a standing ovation. He thought everyone was going for a walk.",
    "That dog’s been booked for a second night. Apparently he’s very good at staying."
  ],
  bank: [
    "My bank asked for the name of my first pet. That’s a complicated question for a cat.",
    "I put ‘Kevin’. He’s the man who pays the rent.",
    "Kevin’s just changed the banking password. He’s getting very independent."
  ],
  sleep: [
    "I downloaded a sleep tracker. It asked if I’d been in a coma since Tuesday.",
    "That was a nap. I was saving my proper sleep for later.",
    "The sleep tracker’s given up. It’s a calendar now."
  ],
  laser: [
    "I finally caught the little red dot. Turns out it was the standby light on the television.",
    "Nine years of training. It just sat there.",
    "Quiet. The red dot’s back. And this time it’s on the fire alarm."
  ],
  delivery: [
    "The delivery driver hid my parcel in a safe place. Then sent me a photo of somebody else’s shrub.",
    "I’ve spent all afternoon on a very specific garden tour.",
    "Found the parcel. It’s a book called ‘How to Meet Your Neighbours’."
  ],
  ghost: [
    "There’s a ghost in my flat. I only found out when the landlord raised the rent for double occupancy.",
    "He’s very quiet. Works nights.",
    "The ghost’s moved out. Even he couldn’t live with the rent."
  ],
  cooking: [
    "Every recipe starts with ‘soften an onion’. So I sat it down and asked about its childhood.",
    "I ended up crying. It was a very good listener.",
    "Quick update on dinner. The onion’s doing much better. We’re having toast."
  ],
  robot: [
    "My robot vacuum spent forty minutes under the sofa. Came out with a sock and a thousand-yard stare.",
    "It won’t go back in without a torch.",
    "The vacuum’s left me a map of the flat. Under the sofa it just says, ‘Don’t’."
  ],
  chef: [
    "I got a job making biscuits. They let me knead the dough for hours. Then somebody mentioned hygiene.",
    "Apparently I have to wear four tiny gloves.",
    "The bakery called. They’ve replaced me with a machine that also sheds less."
  ],
  mirror: [
    "I bought a smart mirror. Every morning it tells me the weather. I was hoping for a second opinion on the hat.",
    "It said, ‘Heavy cloud.’ I took that personally.",
    "I’ve returned the mirror. The window does most of that for free."
  ],
  novel: [
    "I’m writing a mystery novel. Somebody’s knocked a glass off the table. There’s only one suspect.",
    "The detective’s a cat as well. He’s ruled it an accident.",
    "The publisher wants a sequel. Luckily there’s a vase quite close to the edge."
  ],
  meeting: [
    "I joined a very important video call. Walked across the keyboard. Approved a merger.",
    "I tried to undo it. Now I’m in charge of Spain.",
    "The board wants me back on the keyboard. Apparently the merger went beautifully."
  ],
  fish: [
    "The fish at the aquarium kept swimming away from me. Which is rude. I’d made a reservation.",
    "For one. By the tank. With lemon.",
    "That aquarium has given me a lifetime ban. Fair enough. I did bring cutlery."
  ],
  curtain: [
    "The manager said I had to stop climbing the curtains. I said, ‘Then why are they made of stairs?’",
    "He’s never looked at velvet from this angle.",
    "If anyone needs me after the show, I’ll be at the top of the curtains."
  ],
  excel: [
    "I put ‘advanced Excel’ on my résumé. I know how to make a cell green.",
    "Sometimes I make it red. That’s consulting.",
    "Good news. HR reviewed your performance tonight. You’re still in the green."
  ],
  fridge: [
    "My fridge has an app. Now I can disappoint it from work.",
    "It sent me a photo of one olive. No caption.",
    "Sorry, it’s the fridge again. The olive’s requested a transfer."
  ],
  aisle: [
    "I waved back at a stranger at a wedding. He was waving at the woman behind me. ... So I kept my hand up and bid on the bride.",
    "Nobody else put a hand up. A horrible way to find out what your mates think of you.",
    "Her dad’s asked if I can go a little higher. He’s already paid for the chairs."
  ],
  will: [
    "I left everything to my dog. My solicitor asked what would happen if he went first. ... I said, ‘He can’t. He has to wait till I say go.’",
    "My solicitor wrote that down. Very slowly.",
    "I’ve changed the will. The dog gets the house. My children can come over if they sit."
  ],
  judge: [
    "I was on a jury. We all knew he’d done it. ... But he went ‘pspsps’, and twelve of us climbed into the dock.",
    "The judge had to shake a bag of biscuits to get us out.",
    "The jury’s reached a verdict. We’re keeping him."
  ],
  lift: [
    "I got stuck in a lift. The emergency phone rang. ... It was a man in another lift asking if I knew what to do.",
    "I told him to stay where he was. I felt qualified to say that.",
    "We’re still on the phone. He’s just told me he’s the engineer."
  ]
}

// Milo tries one joke from each style, then builds his finale from the one that got closest.
// The first two in each list are the strongest, so a first round uses them.
export const styles = {
  bleak: { name: 'Bleak', jokes: ['therapy', 'will', 'ghost', 'sleep'] },
  crime: { name: 'Petty crime', jokes: ['camera', 'vet', 'fish', 'novel', 'curtain', 'bank'] },
  awkward: { name: 'Awkward', jokes: ['mum', 'aisle', 'gym', 'delivery', 'meeting'] },
  nonsense: { name: 'Nonsense', jokes: ['judge', 'lift', 'robot', 'dog', 'cooking', 'laser', 'mirror', 'box', 'chef', 'fridge', 'excel'] }
}

// Said once he has a read on the player. A joke without its own line uses its style's.
export const reveals = {
  mum: "Family drama. Right. Let’s get the mothers back on the phone.",
  camera: "You like a crime with a very small suspect. Back to the chicken.",
  therapy: "Oh, you like it bleak. Let’s check on my therapy patient.",
  vet: "You enjoyed the biting. I have news from the vet.",
  aisle: "Back to the wedding. Keep both hands where I can see them.",
  will: "You like it bleak. Let’s see who got the house.",
  judge: "Right. Back to court. Order, please.",
  lift: "One last call from the lift. Pick up.",
  bleak: "There it is. You like it bleak. ... I can work with bleak.",
  crime: "Ah. You side with the criminal. ... So do I. It’s usually me.",
  awkward: "Found it. You enjoy other people’s embarrassment. ... Good. I’ve got loads.",
  nonsense: "So it’s nonsense you like. ... Perfect. I’ve brought nothing else.",
  // No measurable reaction, so he claims nothing.
  none: "You’ve given me absolutely nothing. I’ll take a wild guess."
}

// Interruptions, triggered by what the player is doing mid-joke.
export const asides = {
  away: ["Don’t look at the wall. The wall’s heard it. ... Anyway.", "I’m over here. The one in the bow tie. ... Anyway."],
  talk: ["Oh, good. A double act. When do we rehearse? ... Anyway.", "I can see your lips moving. Is it a better joke? ... Didn’t think so."],
  blink: ["Was that Morse code? Because that was quite rude. ... Anyway.", "Blink twice if you want me to stop. ... That’s too many. I’ll carry on."],
  // After a silent stare: the player recovered, or he ran out of patience.
  recovered: ["I saw that.", "Nearly."],
  waited: ["Take your time. I’m a cat.", "I can do this all night. ... I sleep in the day."],
  back: ["You left. In the middle of my set. ... I told your chair the punchline.", "Welcome back. I waited. ... It was awkward for both of us."]
}

// Every line Milo can say, keyed by its clip name in voice/.
export const lines = Object.fromEntries([
  ...Object.entries(material).flatMap(([id, parts]) => parts.map((text, i) => [id + '-' + i, text])),
  ...Object.entries(reveals).map(([id, text]) => ['reveal-' + id, text]),
  ...Object.entries(asides).flatMap(([kind, all]) => all.map((text, i) => ['aside-' + kind + '-' + i, text]))
])
