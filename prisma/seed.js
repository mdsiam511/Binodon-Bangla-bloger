const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
const games = [
['🚀 সুপার স্পেস রকেট','মহাকাশে উল্কা এড়িয়ে রকেট চালিয়ে সর্বোচ্চ স্কোর করো!','https://images.unsplash.com/photo-1614728263952-84ea256f9679?w=500&q=80','HOT KIDS','গেমটি খেলতে নিচের বাটনে ক্লিক করো। মোবাইল ও কম্পিউটার—দুই জায়গাতেই স্মুথ চলবে!'],
['🏎️ টার্বো কার রেসিং 3D','নাইট্রো বুস্ট দিয়ে সব গাড়িকে পেছনে ফেলে চ্যাম্পিয়ন হও!','https://images.unsplash.com/photo-1511882150382-421056c89033?w=500&q=80','POPULAR','হাই-স্পিড কার রেসিং গেম। কয়েন সংগ্রহ করে নতুন সুপারকার আনলক করো।'],
['🧩 ম্যাজিক পাজল কিংডম','মজার সব রঙিন ব্লক মিলিয়ে বাচ্চাদের বুদ্ধি বাড়ানোর গেম।','https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=500&q=80','BRAIN GAME','প্রতিটি লেভেলে নতুন চ্যালেঞ্জ ও মজার অ্যানিমেশন রয়েছে।'],
['🦖 ডাইনো রান অ্যাডভেঞ্চার','জঙ্গলের বাধা পেরিয়ে ছোট্ট ডাইনোসরকে বাঁচিয়ে এগিয়ে যাও!','https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=500&q=80','NEW','এক ক্লিকেই জাম্প করে মজার অ্যাডভেঞ্চার উপভোগ করো।']
];
const novels = [
['রিদ মায়ার প্রেমগাঁথা','জনপ্রিয় ধারাবাহিক','রোমান্টিক','https://images.unsplash.com/photo-1512820790803-83ca734da794?w=500&q=80','রিদ আর মায়ার হৃদয়ছোঁয়া ভালোবাসা, অভিমান ও না বলা কথাগুলোর এক মায়াবী উপন্যাস।','পর্ব ১:\n\nমায়ার চোখের কোণে জমে থাকা নিঃশব্দ অভিমানটা রিদ সহজেই বুঝতে পারত। দুজনের মাঝে শব্দ কম থাকলেও অনুভূতির গভীরতা ছিল আকাশছোঁয়া...'],
['দ্য ভিলেন ক্যান বি আ লাভার','জনপ্রিয় ধারাবাহিক','রোমান্স ও ড্রামা','https://images.unsplash.com/photo-1509021436665-8f07dbf5bf1d?w=500&q=80','যাকে সবাই ভিলেন বলে চেনে, একজনের সামনে এসে সেই মানুষটাই হয়ে ওঠে সবচেয়ে যত্নশীল প্রেমিক!','পর্ব ১:\n\nশহরের মানুষ যার নাম শুনলেই ভয়ে কেঁপে উঠত, তার চোখেই যখন অদ্ভুত কোমলতা ফুটে ওঠে—তখন গল্পের মোড় ঘুরে যায়।'],
['আমার আলাদিন পরিচ্ছেদ ২','জনপ্রিয় ধারাবাহিক','ফ্যান্টাসি ও অ্যাডভেঞ্চার','https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=500&q=80','জাদুর চেরাগ ও রহস্যময় দুনিয়ার নতুন অধ্যায়—যেখানে প্রতিটি পদক্ষেপে অপেক্ষা করছে নতুন বিস্ময়।','পর্ব ১ (পরিচ্ছেদ ২):\n\nপ্রথম পরিচ্ছেদের রহস্য পেরিয়ে এবার শুরু হলো নতুন যাত্রা।'],
['আমৃত্যু ভালোবাসি তোকে','জনপ্রিয় ধারাবাহিক','ভালোবাসার গল্প','https://images.unsplash.com/photo-1532012197267-da84d127e765?w=500&q=80','সময়ের কঠিন পরীক্ষায় টিকে থাকা এক অটুট প্রতিশ্রুতি ও গভীর ভালোবাসার আখ্যান।','পর্ব ১:\n\nজীবনের হাজারো ঝড়ঝাপটার মাঝেও একটি কথাই বারবার মনে পড়ে—যতদিন শ্বাস আছে, ততদিন এই ভালোবাসা অমলিন থাকবে।'],
['প্রেমতৃষা','জনপ্রিয় ধারাবাহিক','রোমান্টিক উপন্যাস','https://images.unsplash.com/photo-1474932430478-367dbb6832c1?w=500&q=80','অপেক্ষা, আকুলতা আর প্রথম দেখার শিহরণে ভরা এক অনবদ্য প্রেমের গল্প।','পর্ব ১:\n\nতৃষ্ণার্ত হৃদয় যেমন এক পশলা বৃষ্টির জন্য অপেক্ষা করে, ঠিক তেমনি এক চিলতে হাসির জন্য কেটে গেছে অনেকটা সময়...'],
['চিত্ত চিরে চৈত্রমাস','জনপ্রিয় ধারাবাহিক','ইমোশনাল ও রোমান্স','https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=500&q=80','চৈত্রের তপ্ত দুপুর আর বুকের ভেতর জমে থাকা নীরব বেদনার মাঝে এক অন্যরকম টানাপোড়েন।','পর্ব ১:\n\nবাইরে প্রখর রোদ, আর ভেতরে এক অদ্ভুত শূন্যতা।'],
['অবরুদ্ধ নিশীথ','জনপ্রিয় ধারাবাহিক','রহস্য ও থ্রিলার','https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=500&q=80','নিঝুম রাতের নিস্তব্ধতা ভেঙে যখন লুকিয়ে থাকা সত্যগুলো একে একে সামনে আসতে থাকে।','পর্ব ১:\n\nচারদিকে ঘন অন্ধকার, ঘড়ির কাঁটা এগোচ্ছে ধীর লয়ে।'],
["The Arrogant Prince's Mayawati",'Popular Series','Royal Romance','https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&q=80','An arrogant prince, a spirited Mayawati, and an unexpected clash of pride and affection.','Chapter 1:\n\nHis pride was legendary across the kingdom, yet Mayawati was the only one who never bowed to his attitude...']
];
const articles = [
['মানুষের মন পড়ার ৭টি গোপন সাইকোলজিক্যাল ট্রিক','Psychology','https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=500&q=80','কারো চোখের পলক ও বডি ল্যাঙ্গুয়েজ দেখে বুঝে নিন সে কী ভাবছে।','মানুষ মুখের কথায় মিথ্যা বললেও তার শরীরের ভাষা সত্যিটা বলে দেয়।'],
['২০২৬ সালের সেরা ৫টি ফ্রি AI টুল যা সময় বাঁচাবে','Tech & AI','https://images.unsplash.com/photo-1677442136019-21780ecad995?w=500&q=80','কোডিং, ডিজাইন এবং লেখার কাজ কয়েক মিনিটেই শেষ করার সেরা টুল।','আধুনিক AI টুলগুলো ব্যবহার করে যেকোনো কনটেন্ট তৈরি, ছবি এডিট এবং প্রজেক্ট প্ল্যানিং আগের চেয়ে দ্রুত করা সম্ভব।']
];
async function main(){
 if(await db.content.count()) { console.log('Seed skipped: content already exists.'); return; }
 for(let i=0;i<games.length;i++){const [title,description,image,badge,body]=games[i]; await db.content.create({data:{type:'GAME',title,description,image,badge,body,sortOrder:i}})}
 for(let i=0;i<novels.length;i++){const [title,author,genre,image,summary,body]=novels[i]; await db.content.create({data:{type:'NOVEL',title,author,genre,image,summary,body,sortOrder:i}})}
 for(let i=0;i<articles.length;i++){const [title,genre,image,summary,body]=articles[i]; await db.content.create({data:{type:'ARTICLE',title,genre,image,summary,body,sortOrder:i}})}
 console.log('Seeded starter content. Game launch URLs and novel chapters can be added from Admin.');
}
main().finally(()=>db.$disconnect());
