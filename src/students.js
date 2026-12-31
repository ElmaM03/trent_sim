// students.js: who you can meet and what they say. All of them are made up. Change names, words and spots here.
// at: [x, z], face: which way they look (degrees, 0 = north, 90 = east). pose: idle, phone, book, wave.
// talk: `hi` is the first thing they say; each choice is [what you say, what they answer, next choices (optional)].
export const STUDENTS = [
  { name: 'Wren', at: [-164, 592], face: 75, pose: 'wave', look: { top: '#2f6b4a', hair: 3, hat: 0, skin: 0 }, hi: 'Welcome to the Rowing Club! The river is flat and there is a free boat. Five hundred metres, down to Faryon Bridge. Fancy a race?', talk: [
    ['Race a crew', 'Good. Who do you want to line up against?', [['The learn-to-row crew', '@row easy'], ['The club crew', '@row steady'], ['The varsity crew', '@row fast']]],
    ['Race other people', 'Brave. Anyone who is online, or somebody you know?', [['Anyone online', '@online'], ['A friend, by link', '@invite']]],
    ['How do I row?', 'It is all rhythm. Press Space, or the Row button, each time the marker reaches the green. The green moves after every stroke, so keep watching. Steer with A and D, or your left thumb.', [['What if I rush?', 'You catch a crab. The blade gets stuck and the boat stops dead. Slow is smooth, smooth is fast.'], ['Got it.', 'Then come and get a boat.']]],
    ['Maybe later.', 'The river is not going anywhere. Well, it is. But it keeps coming.']] },
  { name: 'Remy', at: [-9.56, 9.67], face: 334, pose: 'wave', look: { top: '#a9492c', hair: 1, hat: 0, glasses: 1, skin: 1 }, hi: 'Is that the time? We are late! Everybody is late! Want to race to class?', talk: [
    ['Yes, start a race!', '@class'],
    ['How does it work?', 'I call everyone on campus and we meet by Bata. After 20 seconds I tell you which building class is in. Get there first, any way you like.', [['Any rules?', 'Press E to give someone a shove of a punch. It only stuns them for a moment. And the winner gets to fly. Do not ask me how.'], ['Start a race!', '@class']]],
    ['I have no class today.', 'Lucky. Then why are you running?']] },
  { name: 'Maya', at: [2, 3.6], face: 60, pose: 'wave', look: { top: '#b8452f', hair: 2, hat: 0 }, hi: 'Hey! Best view on campus, right here. I stop on this bridge every single morning.', talk: [
    ['What bridge is this?', 'Faryon Bridge. It ties the two banks together, so everybody crosses it sooner or later.', [['Which side is which?', 'Bata Library and Champlain are on the West Bank. Otonabee, Gzowski and the science buildings are on the East Bank.'], ['Thanks!', 'Any time. Mind the wind!']]],
    ['Where should I go first?', 'Bata Library. Walk straight across the bridge and it will be right in front of you.'],
    ['What is there to do?', 'Go race a boat! Follow the river downstream to the Rowing Club and find Wren by the dock. The red flag on the map marks it.', [['And after that?', 'Find the college mascots! Six of them are hiding around campus. Ask anybody, everyone has seen something.'], ['On my way!', 'Pull hard! The finish line is just past me, so I will be watching.']]]] },
  { name: 'Theo', at: [-60, 31], face: 100, pose: 'book', look: { top: '#3d5a80', hair: 1, hat: 0, glasses: 1 }, hi: 'Shh. Kidding, we are outside. I have a paper due and I came out here to avoid it.', talk: [
    ['What is it about?', 'Rivers. I figured if I sat next to one, it would write itself.', [['Did it?', 'The river has given me one sentence. It was a good sentence, though.'], ['Good luck.', 'I will take all the luck you have got.']]],
    ['Is the library busy?', 'It fills up when midterms get close. Go early if you want a window seat.'],
    ['I will leave you to it.', 'Please stay. No? Okay. Back to the rivers.']] },
  { name: 'Priya', at: [-97.4, 161.2], face: 60, pose: 'phone', look: { top: '#6a8f4e', hair: 2, hat: 0, skin: 2 }, hi: 'Oh, hi! I am waiting for my group. We said noon. It is noon somewhere.', talk: [
    ['What are you working on?', 'A presentation. I have done the slides, the script, and the snacks.', [['And the others?', 'They have done an excellent job of saying they are on their way.'], ['Snacks matter.', 'Finally, someone who understands group work.']]],
    ['What is this building?', 'The Student Centre. Good place to meet people. In theory.'],
    ['Hope they turn up!', 'Me too. See you around!']] },
  { name: 'Eli', at: [-84.5, -45], face: 200, pose: 'idle', look: { top: '#5b7f8c', hair: 1, hat: 0 }, hi: 'You look like someone who appreciates concrete.', talk: [
    ['Should I?', 'Here, yes. Ron Thom designed Champlain so it feels like it grew out of the riverbank.', [['It does, a bit.', 'Give it ten minutes. You will start touching walls. Everyone does.'], ['It is grey.', 'It is about forty kinds of grey. Look closer!']]],
    ['Is it easy to get lost?', 'Very. There are passages under the buildings. Getting lost is how you find the nice courtyards.'],
    ['I prefer trees.', 'Then you came in the right month.']] },
  { name: 'Hana', at: [-167.5, 3], face: 90, pose: 'phone', look: { top: '#7a4b8c', hair: 4, hat: 0, skin: 1 }, hi: 'I am taking a photo of every orange tree on campus. I may have made a mistake.', talk: [
    ['How many so far?', 'Two hundred and six. I have not left the West Bank.', [['There are more across the river.', 'Do not tell me that. Actually, do. Which way?'], ['Which is the best?', 'The one behind you. No, do not look, it gets shy.']]],
    ['Why orange?', 'Red was too easy.'],
    ['Good luck!', 'Thank you! Two hundred and seven...']] },
  { name: 'Marcus', at: [-206, 270], face: 200, pose: 'idle', look: { top: '#2f6b4a', hair: 1, hat: 1, skin: 3 }, hi: 'If I stand here long enough, it counts as a warm-up.', talk: [
    ['Going to the gym?', 'Climbing wall. I am terrible at it and I love it.', [['How high have you got?', 'High enough to regret it. Coming down is the real sport.'], ['I might try it.', 'Do! Everyone is friendly. Everyone also falls off.']]],
    ['Do you run too?', 'Only when the bus is leaving. You are faster than me, I saw you.'],
    ['See you!', 'Go on, sprint. The leaves fly up behind you.']] },
  { name: 'Noor', at: [204, 35], face: 270, pose: 'book', look: { top: '#46708a', hair: 4, hat: 0, skin: 2 }, hi: 'Hi! Are you new? You have the look of somebody reading every sign.', talk: [
    ['Is it that obvious?', 'A little. I was the same. I found my first class ten minutes after it ended.', [['How do I avoid that?', 'Walk the route the day before. And open the map, it helps a lot.'], ['What happened?', 'The professor was still there. We had a nice chat. It worked out.']]],
    ['What is this place?', 'Otonabee College. The residences with the red roofs are just down the hill.'],
    ['Just visiting.', 'Then see the river before you go.']] },
  { name: 'Sam', at: [199.5, -65], face: 20, pose: 'idle', look: { top: '#8c5637', hair: 3, hat: 0, glasses: 1 }, hi: 'Quick question. Do you know which door goes to Wenjack Theatre?', talk: [
    ['Behind you, I think.', 'Behind me. The whole time. I have been here for six minutes.', [['It happens.', 'It happens to me weekly. Thank you!'], ['Late for class?', 'I prefer "dramatically early for the next one".']]],
    ['No idea, sorry.', 'Then we are lost together. That is basically friendship.'],
    ['Check the map.', 'You are wise. Wise and well dressed.']] },
  { name: 'Jordan', at: [209.9, 149.9], face: 90, pose: 'phone', look: { top: '#556b2f', hair: 1, hat: 1 }, hi: 'Waiting for the GO bus. Well. The GO bus is right there. I am enjoying my last five minutes.', talk: [
    ['Heading home?', 'For the weekend. My laundry bag has its own seat.', [['Respect.', 'It is a long story and it does not smell great.'], ['Back on Monday?', 'With clean socks and leftovers. A new person.']]],
    ['Will you miss it here?', 'It is two days. But look at those trees. Yes.'],
    ['Safe trip!', 'Thanks! Catch you Monday.']] },
  { name: 'Aiyana', at: [327, 63.2], face: 95, pose: 'wave', look: { top: '#a34a5e', hair: 2, hat: 0, skin: 2 }, hi: 'Morning! Or afternoon. I live right here, so time is more of a suggestion.', talk: [
    ['How is living on campus?', 'You can wake up fifteen minutes before class. I would not recommend it. I do it daily.', [['Is it quiet?', 'The geese are not. Everyone else is lovely.'], ['Favourite spot?', 'The river path, early, when there is mist on the water.']]],
    ['Any advice?', 'Say hello to people. You have already started, so you are ahead.'],
    ['Have a good one!', 'You too, neighbour!']] },
  { name: 'Lucas', at: [122, -39], face: 160, pose: 'book', look: { top: '#a3683f', hair: 1, hat: 0 }, hi: 'I am testing a theory that this terrace gets the best sun on the East Bank.', talk: [
    ['And the result?', 'Inconclusive. I need to sit out here for several more weeks.', [['For science.', 'For science! See, you get it.'], ['What do you study?', 'Physics. So this is technically an experiment about photons.']]],
    ['Where are the labs?', 'All around you. Science Complex that way, Chemical Sciences down the steps.'],
    ['Enjoy the sun.', 'Rigorously.']] },
];
// what students on the move say if you stop them
export const HELLOS = ['Hey! Can\'t stop, seminar in five.', 'Hi there! Isn\'t it gorgeous out?', 'Oh, hello! I love your scarf.', 'Hey. Have you seen a blue water bottle? No? Okay.', 'Hi! The leaves are unreal this week.', 'Morning! Wait, is it still morning?', 'Hey! Watch out for the geese by the river.', 'Hi! I\'m on step nine thousand. Nearly there.', 'Hello! If you are looking for the library, follow the river.', 'Hey! I just finished a midterm. I am free!', 'Hi! Sorry, my hands are full of coffee.', 'Oh hey! See you in class. Probably.'];
