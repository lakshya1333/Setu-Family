// A second invented set, labelled by hand before any model run. Do not tune the prompt against it.
import type { Case } from "../src/evaluate.js";

const q = { types: ["question" as const] };
const r = { types: ["request" as const] };
const p = { types: ["promise" as const] };
const d = { types: ["date" as const] };
const h = { types: ["info" as const] };
const answered = { done: true };

export const CASES: Case[] = [
  [2, "07:30", "Mummy", "shubh prabhat sabko 🙏"],
  [2, "09:10", "Daddy", "Nikhil, ghar ka property tax is mahine bharna padega", { types: ["request", "date"] }],
  [2, "09:45", "Nikhil", "ok daddy main kal online bhar dunga", p],
  [3, "14:00", "Mummy", "washing machine se paani leak ho raha hai", { types: ["request", "info", "question"] }],
  [3, "14:20", "Ritu", "mechanic ko main phone karti hu", { types: ["promise"], optional: true }],
  [4, "11:00", "Daddy", "PAN aur Aadhaar link karna hai, kaise hoga?", { ...q, ...answered }],
  [4, "11:30", "Ritu", "daddy income tax ki site pe 'Link Aadhaar' wale button se ho jayega"],
  [5, "20:15", "Mummy", "kal raat se sar dard ho raha hai", h],
  [5, "20:40", "Nikhil", "aaram karo mummy"],
  [6, "10:00", "Mummy", "Ritu tumhara passport kab expire ho raha hai?", q],
  [7, "18:30", "Daddy", "Forwarded: is message ko 10 logon ko bhejo, shubh samachar milega"],
  [8, "08:50", "Daddy", "meri dawai courier se bhej dena", { ...r, ...answered }],
  [8, "13:00", "Ritu", "bhej di daddy, kal tak pahunch jayegi"],
  [9, "21:10", "Nikhil", "aaj traffic ne pagal kar diya"],
  [10, "09:00", "Mummy", "14 tareekh ko buaji ke yahan puja hai", d],
  [10, "09:30", "Ritu", "main saree le aaungi aapke liye", p],
  [11, "16:00", "Daddy", "TV ka recharge khatam ho gaya", { types: ["request", "info"] }],
  [11, "16:05", "Nikhil", "abhi kar deta hu", p],
  [12, "12:00", "Mummy", "Nikhil ghar kab aa rahe ho?", q],
  [13, "07:00", "Daddy", "good morning"],
  [14, "19:45", "Mummy", "WhatsApp pe video call kaise lagate hain group mein", q],
  [15, "10:30", "Daddy", "bank wale KYC ke liye 22 tak bula rahe hain", d],
  [16, "15:00", "Mummy", "mere liye ek nayi chappal le aana", r],
  [17, "18:00", "Ritu", "exam khatam, finally!! 🎉"],
  [18, "09:20", "Daddy", "sugar test ka report aaya, thoda zyada hai", h],
  [18, "09:40", "Nikhil", "report mujhe bhejo daddy, main doctor se baat karunga", { types: ["promise", "request"] }],
  [19, "11:00", "Mummy", "gas wala aaya tha, paise de diye"],
  [20, "20:00", "Mummy", "पापा की दवाई का पर्चा कहाँ रखा है?", { ...q, ...answered }],
  [20, "20:10", "Ritu", "अलमारी की ऊपर वाली दराज़ में है मम्मी"],
  [21, "08:00", "Daddy", "kal subah 6 baje station chhodne aa jaana", r],
  [22, "22:00", "Nikhil", "good night"],
  [23, "17:30", "Mummy", "new year pe aaoge na dono?", q],
  [23, "17:50", "Ritu", "dekhte hain mummy"],
];
