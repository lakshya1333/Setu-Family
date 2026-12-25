// Invented messages, written to be messy. Labels were decided by hand before any model run.
import type { Case } from "../src/evaluate.js";

const q = { types: ["question" as const] };
const r = { types: ["request" as const] };
const p = { types: ["promise" as const] };
const d = { types: ["date" as const] };
/** Fine to list or to leave out, so it counts neither way. */
const maybe = { types: ["info" as const, "date" as const, "request" as const, "question" as const], optional: true };

export const CASES: Case[] = [
  // [day of Dec 2026, time, sender, text, label]
  [1, "08:02", "Maa", "gm beta 🌞"],
  [1, "08:40", "Ankit", "gm maa"],
  [1, "11:15", "Maa", "BP ki goli khatam hone wali h, 2 din ki bachi h bas", { types: ["request", "info"] }],
  [1, "11:50", "Ankit", "aaj sham ko order kar dunga", p],
  [2, "19:30", "Papa", "beta ye LIC ka premium kab tak bharna hai??", { ...q, done: true }],
  [2, "19:48", "Sneha", "papa 15 tareekh last date hai", d],
  [3, "09:05", "Papa", "Gas cylinder book kar dena koi", { ...r, done: true }],
  [3, "09:30", "Sneha", "ho gaya papa, book kar diya"],
  [4, "13:00", "Maa", "Forwarded many times: subah khali pet garam paani piyo, 100 bimari door"],
  [4, "22:10", "Ankit", "hahaha kya match tha yaar 😂"],
  [5, "10:12", "Maa", "phone mein storage full dikha raha hai, photo nahi le pa rahi", { types: ["question", "request"] }],
  [6, "18:00", "Maa", "nani ka birthday 12 ko hai, bhoolna mat", d],
  [6, "18:20", "Sneha", "main cake order karungi", p],
  [7, "07:45", "Papa", "Aadhaar mein address change kaise hota hai", q],
  [8, "20:00", "Maa", "khana khaya?"],
  [8, "20:30", "Ankit", "ha"],
  [9, "12:00", "Papa", "car ka insurance is mahine khatam ho raha h, renew karna padega", { types: ["date", "request", "info"] }],
  [9, "12:25", "Ankit", "Papa mai weekend pe dekh leta hu", p],
  [10, "16:40", "Sneha", "maa aapka eye checkup 18 ko 11 baje hai, yaad rakhna", d],
  [10, "17:00", "Maa", "theek hai"],
  [11, "09:10", "Maa", "aaj kal ghutne mein bahut dard rehta h", { types: ["info"] }],
  [11, "09:40", "Ankit", "doctor ko dikhao maa, chalo main appointment le leta hu", p],
  [12, "21:00", "Papa", "good night all"],
  [13, "14:15", "Maa", "Ankit jab time mile to phone karna", r],
  [15, "08:30", "Maa", "TV ka remote kaam nhi kr rha, kya karu?", { ...q, done: true }],
  [15, "08:55", "Sneha", "battery badal ke dekho maa, drawer mein nayi rakhi hai"],
  [16, "19:00", "Papa", "pension wala form 20 tak jama karna hai bank mein", d],
  [16, "19:05", "Papa", "mera chashma bhi banwana hai", r],
  [17, "10:00", "Sneha", "guys office party thi kal, bahut late ho gaya"],
  [18, "15:30", "Maa", "Sneha diwali wali photos bhej do na", { ...r, done: true }],
  [18, "15:45", "Sneha", "<photos ka link> ye lo maa, sab daal di"],
  [19, "11:11", "Maa", "bijli wale aaye the, bol rahe meter badlega monday ko", maybe],
  [20, "09:00", "Papa", "Internet bahut slow chal raha hai 2 din se", { types: ["question", "request", "info"] }],
  [20, "09:20", "Ankit", "complaint daal dunga papa", p],
  [21, "18:45", "Maa", "Mausi puch rahi thi shaadi mein aa rahe ho ya nahi?", q],
  [22, "10:30", "Sneha", "मम्मी मैं संडे को आऊंगी", p],
  [23, "12:00", "Maa", "achha"],
];
