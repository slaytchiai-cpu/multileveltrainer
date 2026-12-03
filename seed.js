// Namuna testlar. Haqiqiy testlarni Admin panel orqali qo'shasiz.
module.exports = [
{ section:'reading', title:'Reading Mock 1', content:{ parts:[
 { title:'Part 1', text:'Tashkent is the capital of Uzbekistan and one of the oldest cities in Central Asia. Over its long history it has been a major stop on the Silk Road. Today, it is known for its metro, which is decorated with beautiful mosaics and chandeliers, and for its lively bazaars where visitors can buy spices, dried fruit and handmade ceramics.',
   questions:[
    {q:'Tashkent is described as...', options:['a new city','one of the oldest cities in the region','a small village','a port city'], answer:1},
    {q:'What is special about the metro?', options:['It is very cheap','It is the longest in Asia','It has decorated stations','It is underground only in summer'], answer:2},
    {q:'What can visitors buy at bazaars?', options:['Cars','Spices and ceramics','Computers','Furniture'], answer:1}]},
 { title:'Part 2', text:'Remote work has changed how many people think about careers. Employees save time on commuting and often report better work-life balance. However, some workers feel isolated, and managers worry about teamwork. Many companies now choose a hybrid model, where staff spend a few days in the office and the rest at home.',
   questions:[
    {q:'A benefit of remote work is...', options:['longer commutes','saved commuting time','higher rent','fewer holidays'], answer:1},
    {q:'What problem do some workers feel?', options:['Isolation','Too much teamwork','Low salary','No internet'], answer:0},
    {q:'What is the hybrid model?', options:['Only office work','Only home work','A mix of office and home work','Working at night'], answer:2}]}
]}},
{ section:'listening', title:'Listening Mock 1', content:{ parts:[
 { title:'Part 1', script:'Good morning, passengers. The train to Samarkand will depart from platform four at nine fifteen, not nine thirty as announced earlier. Please note that the dining car is closed today. Thank you for travelling with us.',
   questions:[
    {q:'Which platform does the train leave from?', options:['Platform 2','Platform 4','Platform 9','Platform 15'], answer:1},
    {q:'What time will the train depart?', options:['9:15','9:30','4:15','4:30'], answer:0},
    {q:'What is closed today?', options:['The ticket office','The platform','The dining car','The station'], answer:2}]},
 { title:'Part 2', script:'Welcome to the university library. You can borrow up to five books for two weeks. If you need more time, you may renew a book online once. The silent study room is on the second floor and is open until ten in the evening.',
   questions:[
    {q:'How many books can you borrow?', options:['Two','Five','Ten','Fifteen'], answer:1},
    {q:'How can you renew a book?', options:['By phone','At the desk','Online','By email'], answer:2},
    {q:'Where is the silent study room?', options:['First floor','Second floor','Third floor','Basement'], answer:1}]}
]}},
{ section:'writing', title:'Writing Mock 1', content:{ tasks:[
 { prompt:'Part 1 (informal letter). Your English-speaking friend is planning to visit Uzbekistan. Write a letter (120-150 words) telling him/her what places to see and what to bring.', minWords:120 },
 { prompt:'Part 2 (essay). Some people think children should start learning a foreign language at primary school. Others believe it is better to start later. Discuss both views and give your opinion (180-220 words).', minWords:180 }
]}},
{ section:'speaking', title:'Speaking Mock 1', content:{ parts:[
 { prompt:'Part 1. Tell me about your hometown. What do you like about living there?', seconds:60 },
 { prompt:'Part 2. Describe a person who has influenced you. Say who the person is, how you know them, and why they are important to you.', seconds:120 },
 { prompt:'Part 3. Some people say technology makes our lives more difficult, not easier. Do you agree? Give reasons and examples.', seconds:120 }
]}}
];
