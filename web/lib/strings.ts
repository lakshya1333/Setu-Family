import type { Language } from "../../server/src/languages";
export type { Language };

/** Parent screen text. Translations other than Hindi and English still need a native speaker's check.
 *   A new language needs one entry here and one in server/src/languages.ts. */
export const STRINGS = {
  "hi-IN": {
    journeySent: "भेज दिया", journeySeen: "देख लिया", journeyAnswered: "जवाब आया",
    label: "हिंदी", greeting: "नमस्ते", ask: "पूछिए", guides: "मेरे निर्देश", mine: "मेरे सवाल",
    tap: "बोलने के लिए दबाइए", listening: "बोलिए। पूरा होने पर दबाइए", hearing: "आपकी आवाज़ समझ रहा हूँ", thinking: "जवाब ढूँढ रहा हूँ",
    youAsked: "आपने पूछा", play: "जवाब सुनिए", stop: "रोकिए", again: "दूसरा सवाल पूछिए", type: "या यहाँ लिखिए", send: "भेजिए",
    unknown: "इसका जवाब मेरे पास नहीं है।", askChild: "बच्चे से पूछिए", sent: "आपका सवाल भेज दिया गया है।", waiting: "जवाब का इंतज़ार है", answered: "जवाब आ गया",
    noGuides: "अभी कोई निर्देश नहीं है।", noRequests: "आपने अभी कोई सवाल नहीं भेजा।", micBlocked: "माइक की अनुमति नहीं मिली। अनुमति दीजिए या सवाल लिखिए।", retry: "फिर कोशिश करें", from: "इस निर्देश से",
    readPaper: "कागज़ या बिल पढ़वाइए", reading: "कागज़ पढ़ रहा हूँ। थोड़ा समय लगेगा", amount: "रकम", due: "आखिरी तारीख",
    warning: "सावधान! यह धोखा हो सकता है। OTP, PIN या पैसे मत भेजिए। पहले बच्चे से पूछिए।",
    childVideo: "बच्चे का वीडियो संदेश",
  },
  "bn-IN": {
    journeySent: "পাঠানো হয়েছে", journeySeen: "দেখেছে", journeyAnswered: "উত্তর এসেছে",
    label: "বাংলা", greeting: "নমস্কার", ask: "জিজ্ঞাসা", guides: "আমার নির্দেশ", mine: "আমার প্রশ্ন", tap: "বলতে এখানে চাপুন", listening: "বলুন। শেষ হলে চাপুন", hearing: "আপনার কথা বোঝা হচ্ছে", thinking: "উত্তর খোঁজা হচ্ছে", youAsked: "আপনি জিজ্ঞাসা করেছেন", play: "উত্তর শুনুন", stop: "থামান", again: "আরেকটি প্রশ্ন করুন", type: "অথবা এখানে লিখুন", send: "পাঠান", unknown: "এর উত্তর আমার কাছে নেই।", askChild: "সন্তানকে জিজ্ঞাসা করুন", sent: "আপনার প্রশ্ন পাঠানো হয়েছে।", waiting: "উত্তরের অপেক্ষা", answered: "উত্তর এসেছে", noGuides: "এখনও কোনো নির্দেশ নেই।", noRequests: "আপনি এখনও কোনো প্রশ্ন পাঠাননি।", micBlocked: "মাইকের অনুমতি পাওয়া যায়নি। অনুমতি দিন অথবা প্রশ্নটি লিখুন।", retry: "আবার চেষ্টা করুন", from: "যে নির্দেশ থেকে",
    readPaper: "কাগজ বা বিল পড়ান", reading: "কাগজ পড়া হচ্ছে। একটু সময় লাগবে", amount: "টাকার পরিমাণ", due: "শেষ তারিখ",
    warning: "সাবধান! এটি প্রতারণা হতে পারে। OTP, PIN বা টাকা দেবেন না। আগে সন্তানকে জিজ্ঞাসা করুন।",
    childVideo: "সন্তানের ভিডিও বার্তা",
  },
  "ta-IN": {
    journeySent: "அனுப்பப்பட்டது", journeySeen: "பார்த்தார்", journeyAnswered: "பதில் வந்தது",
    label: "தமிழ்", greeting: "வணக்கம்", ask: "கேளுங்கள்", guides: "என் வழிமுறைகள்", mine: "என் கேள்விகள்", tap: "பேச இங்கே அழுத்துங்கள்", listening: "பேசுங்கள். முடிந்ததும் அழுத்துங்கள்", hearing: "உங்கள் குரலைப் புரிந்துகொள்கிறேன்", thinking: "பதிலைத் தேடுகிறேன்", youAsked: "நீங்கள் கேட்டது", play: "பதிலைக் கேளுங்கள்", stop: "நிறுத்து", again: "இன்னொரு கேள்வி கேளுங்கள்", type: "அல்லது இங்கே எழுதுங்கள்", send: "அனுப்பு", unknown: "இதற்கான பதில் என்னிடம் இல்லை.", askChild: "பிள்ளையிடம் கேளுங்கள்", sent: "உங்கள் கேள்வி அனுப்பப்பட்டது.", waiting: "பதிலுக்காகக் காத்திருக்கிறது", answered: "பதில் வந்துவிட்டது", noGuides: "இன்னும் வழிமுறைகள் இல்லை.", noRequests: "நீங்கள் இன்னும் கேள்வி அனுப்பவில்லை.", micBlocked: "மைக் அனுமதி இல்லை. அனுமதி கொடுங்கள் அல்லது கேள்வியை எழுதுங்கள்.", retry: "மீண்டும் முயலுங்கள்", from: "இந்த வழிமுறையிலிருந்து",
    readPaper: "காகிதம் அல்லது பில் படிக்கவும்", reading: "காகிதத்தைப் படிக்கிறேன். சிறிது நேரம் ஆகும்", amount: "தொகை", due: "கடைசி தேதி",
    warning: "கவனம்! இது மோசடியாக இருக்கலாம். OTP, PIN அல்லது பணம் அனுப்பாதீர்கள். முதலில் பிள்ளையிடம் கேளுங்கள்.",
    childVideo: "பிள்ளையின் வீடியோ செய்தி",
  },
  "te-IN": {
    journeySent: "పంపారు", journeySeen: "చూశారు", journeyAnswered: "సమాధానం వచ్చింది",
    label: "తెలుగు", greeting: "నమస్తే", ask: "అడగండి", guides: "నా సూచనలు", mine: "నా ప్రశ్నలు", tap: "మాట్లాడటానికి నొక్కండి", listening: "మాట్లాడండి. పూర్తయ్యాక నొక్కండి", hearing: "మీ మాట అర్థం చేసుకుంటున్నాను", thinking: "సమాధానం వెతుకుతున్నాను", youAsked: "మీరు అడిగినది", play: "సమాధానం వినండి", stop: "ఆపండి", again: "మరో ప్రశ్న అడగండి", type: "లేదా ఇక్కడ రాయండి", send: "పంపండి", unknown: "దీనికి సమాధానం నా దగ్గర లేదు.", askChild: "పిల్లలను అడగండి", sent: "మీ ప్రశ్న పంపబడింది.", waiting: "సమాధానం కోసం వేచి ఉంది", answered: "సమాధానం వచ్చింది", noGuides: "ఇంకా సూచనలు లేవు.", noRequests: "మీరు ఇంకా ప్రశ్నలు పంపలేదు.", micBlocked: "మైక్ అనుమతి లేదు. అనుమతి ఇవ్వండి లేదా ప్రశ్న రాయండి.", retry: "మళ్లీ ప్రయత్నించండి", from: "ఈ సూచన నుండి",
    readPaper: "కాగితం లేదా బిల్లు చదివించండి", reading: "కాగితం చదువుతున్నాను. కొంచెం సమయం పడుతుంది", amount: "మొత్తం", due: "చివరి తేదీ",
    warning: "జాగ్రత్త! ఇది మోసం కావచ్చు. OTP, PIN లేదా డబ్బు పంపకండి. ముందు పిల్లలను అడగండి.",
    childVideo: "మీ బిడ్డ వీడియో సందేశం",
  },
  "mr-IN": {
    journeySent: "पाठवला", journeySeen: "पाहिला", journeyAnswered: "उत्तर आले",
    label: "मराठी", greeting: "नमस्कार", ask: "विचारा", guides: "माझ्या सूचना", mine: "माझे प्रश्न", tap: "बोलण्यासाठी दाबा", listening: "बोला. झाल्यावर दाबा", hearing: "तुमचा आवाज समजून घेत आहे", thinking: "उत्तर शोधत आहे", youAsked: "तुम्ही विचारले", play: "उत्तर ऐका", stop: "थांबवा", again: "दुसरा प्रश्न विचारा", type: "किंवा इथे लिहा", send: "पाठवा", unknown: "याचे उत्तर माझ्याकडे नाही.", askChild: "मुलांना विचारा", sent: "तुमचा प्रश्न पाठवला आहे.", waiting: "उत्तराची वाट पाहत आहे", answered: "उत्तर आले", noGuides: "अजून कोणत्याही सूचना नाहीत.", noRequests: "तुम्ही अजून प्रश्न पाठवलेला नाही.", micBlocked: "माइकची परवानगी मिळाली नाही. परवानगी द्या किंवा प्रश्न लिहा.", retry: "पुन्हा प्रयत्न करा", from: "या सूचनेतून",
    readPaper: "कागद किंवा बिल वाचून घ्या", reading: "कागद वाचत आहे. थोडा वेळ लागेल", amount: "रक्कम", due: "शेवटची तारीख",
    warning: "सावधान! ही फसवणूक असू शकते. OTP, PIN किंवा पैसे पाठवू नका. आधी मुलांना विचारा.",
    childVideo: "मुलाचा व्हिडिओ संदेश",
  },
  "gu-IN": {
    journeySent: "મોકલ્યો", journeySeen: "જોયો", journeyAnswered: "જવાબ આવ્યો",
    label: "ગુજરાતી", greeting: "નમસ્તે", ask: "પૂછો", guides: "મારી સૂચનાઓ", mine: "મારા પ્રશ્નો", tap: "બોલવા માટે દબાવો", listening: "બોલો. પૂરું થાય ત્યારે દબાવો", hearing: "તમારો અવાજ સમજી રહ્યા છીએ", thinking: "જવાબ શોધી રહ્યા છીએ", youAsked: "તમે પૂછ્યું", play: "જવાબ સાંભળો", stop: "રોકો", again: "બીજો પ્રશ્ન પૂછો", type: "અથવા અહીં લખો", send: "મોકલો", unknown: "આનો જવાબ મારી પાસે નથી.", askChild: "બાળકને પૂછો", sent: "તમારો પ્રશ્ન મોકલી દીધો છે.", waiting: "જવાબની રાહ છે", answered: "જવાબ આવી ગયો", noGuides: "હજી કોઈ સૂચના નથી.", noRequests: "તમે હજી કોઈ પ્રશ્ન મોકલ્યો નથી.", micBlocked: "માઇકની પરવાનગી મળી નથી. પરવાનગી આપો અથવા પ્રશ્ન લખો.", retry: "ફરી પ્રયાસ કરો", from: "આ સૂચનામાંથી",
    readPaper: "કાગળ કે બિલ વંચાવો", reading: "કાગળ વાંચી રહ્યા છીએ. થોડો સમય લાગશે", amount: "રકમ", due: "છેલ્લી તારીખ",
    warning: "સાવધાન! આ છેતરપિંડી હોઈ શકે. OTP, PIN કે પૈસા મોકલશો નહીં. પહેલા બાળકને પૂછો.",
    childVideo: "બાળકનો વીડિયો સંદેશ",
  },
  "kn-IN": {
    journeySent: "ಕಳುಹಿಸಲಾಗಿದೆ", journeySeen: "ನೋಡಿದರು", journeyAnswered: "ಉತ್ತರ ಬಂದಿದೆ",
    label: "ಕನ್ನಡ", greeting: "ನಮಸ್ಕಾರ", ask: "ಕೇಳಿ", guides: "ನನ್ನ ಸೂಚನೆಗಳು", mine: "ನನ್ನ ಪ್ರಶ್ನೆಗಳು", tap: "ಮಾತನಾಡಲು ಒತ್ತಿ", listening: "ಮಾತನಾಡಿ. ಮುಗಿದಾಗ ಒತ್ತಿ", hearing: "ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ", thinking: "ಉತ್ತರ ಹುಡುಕುತ್ತಿದ್ದೇನೆ", youAsked: "ನೀವು ಕೇಳಿದ್ದು", play: "ಉತ್ತರ ಕೇಳಿ", stop: "ನಿಲ್ಲಿಸಿ", again: "ಇನ್ನೊಂದು ಪ್ರಶ್ನೆ ಕೇಳಿ", type: "ಅಥವಾ ಇಲ್ಲಿ ಬರೆಯಿರಿ", send: "ಕಳುಹಿಸಿ", unknown: "ಇದಕ್ಕೆ ಉತ್ತರ ನನ್ನ ಬಳಿ ಇಲ್ಲ.", askChild: "ಮಕ್ಕಳನ್ನು ಕೇಳಿ", sent: "ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಕಳುಹಿಸಲಾಗಿದೆ.", waiting: "ಉತ್ತರಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದೆ", answered: "ಉತ್ತರ ಬಂದಿದೆ", noGuides: "ಇನ್ನೂ ಸೂಚನೆಗಳಿಲ್ಲ.", noRequests: "ನೀವು ಇನ್ನೂ ಪ್ರಶ್ನೆ ಕಳುಹಿಸಿಲ್ಲ.", micBlocked: "ಮೈಕ್ ಅನುಮತಿ ಸಿಗಲಿಲ್ಲ. ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ಪ್ರಶ್ನೆ ಬರೆಯಿರಿ.", retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ", from: "ಈ ಸೂಚನೆಯಿಂದ",
    readPaper: "ಕಾಗದ ಅಥವಾ ಬಿಲ್ ಓದಿಸಿ", reading: "ಕಾಗದ ಓದುತ್ತಿದ್ದೇನೆ. ಸ್ವಲ್ಪ ಸಮಯ ಬೇಕು", amount: "ಮೊತ್ತ", due: "ಕೊನೆಯ ದಿನಾಂಕ",
    warning: "ಎಚ್ಚರ! ಇದು ಮೋಸವಾಗಿರಬಹುದು. OTP, PIN ಅಥವಾ ಹಣ ಕಳುಹಿಸಬೇಡಿ. ಮೊದಲು ಮಕ್ಕಳನ್ನು ಕೇಳಿ.",
    childVideo: "ಮಗುವಿನ ವೀಡಿಯೊ ಸಂದೇಶ",
  },
  "ml-IN": {
    journeySent: "അയച്ചു", journeySeen: "കണ്ടു", journeyAnswered: "ഉത്തരം വന്നു",
    label: "മലയാളം", greeting: "നമസ്കാരം", ask: "ചോദിക്കൂ", guides: "എന്റെ നിർദേശങ്ങൾ", mine: "എന്റെ ചോദ്യങ്ങൾ", tap: "സംസാരിക്കാൻ അമർത്തൂ", listening: "പറയൂ. കഴിഞ്ഞാൽ അമർത്തൂ", hearing: "നിങ്ങളുടെ ശബ്ദം മനസ്സിലാക്കുന്നു", thinking: "ഉത്തരം തിരയുന്നു", youAsked: "നിങ്ങൾ ചോദിച്ചത്", play: "ഉത്തരം കേൾക്കൂ", stop: "നിർത്തൂ", again: "മറ്റൊരു ചോദ്യം ചോദിക്കൂ", type: "അല്ലെങ്കിൽ ഇവിടെ എഴുതൂ", send: "അയയ്ക്കൂ", unknown: "ഇതിന്റെ ഉത്തരം എന്റെ പക്കലില്ല.", askChild: "മക്കളോട് ചോദിക്കൂ", sent: "നിങ്ങളുടെ ചോദ്യം അയച്ചു.", waiting: "ഉത്തരത്തിനായി കാത്തിരിക്കുന്നു", answered: "ഉത്തരം വന്നു", noGuides: "ഇതുവരെ നിർദേശങ്ങളില്ല.", noRequests: "നിങ്ങൾ ഇതുവരെ ചോദ്യം അയച്ചിട്ടില്ല.", micBlocked: "മൈക്ക് അനുമതി ലഭിച്ചില്ല. അനുമതി നൽകൂ അല്ലെങ്കിൽ ചോദ്യം എഴുതൂ.", retry: "വീണ്ടും ശ്രമിക്കൂ", from: "ഈ നിർദേശത്തിൽ നിന്ന്",
    readPaper: "കടലാസ് അല്ലെങ്കിൽ ബിൽ വായിപ്പിക്കൂ", reading: "കടലാസ് വായിക്കുന്നു. അല്പം സമയമെടുക്കും", amount: "തുക", due: "അവസാന തീയതി",
    warning: "ശ്രദ്ധിക്കൂ! ഇത് തട്ടിപ്പാകാം. OTP, PIN, പണം എന്നിവ അയയ്ക്കരുത്. ആദ്യം മക്കളോട് ചോദിക്കൂ.",
    childVideo: "മക്കളുടെ വീഡിയോ സന്ദേശം",
  },
  "pa-IN": {
    journeySent: "ਭੇਜ ਦਿੱਤਾ", journeySeen: "ਵੇਖ ਲਿਆ", journeyAnswered: "ਜਵਾਬ ਆਇਆ",
    label: "ਪੰਜਾਬੀ", greeting: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ", ask: "ਪੁੱਛੋ", guides: "ਮੇਰੀਆਂ ਹਦਾਇਤਾਂ", mine: "ਮੇਰੇ ਸਵਾਲ", tap: "ਬੋਲਣ ਲਈ ਦਬਾਓ", listening: "ਬੋਲੋ। ਪੂਰਾ ਹੋਣ ਤੇ ਦਬਾਓ", hearing: "ਤੁਹਾਡੀ ਆਵਾਜ਼ ਸਮਝ ਰਹੇ ਹਾਂ", thinking: "ਜਵਾਬ ਲੱਭ ਰਹੇ ਹਾਂ", youAsked: "ਤੁਸੀਂ ਪੁੱਛਿਆ", play: "ਜਵਾਬ ਸੁਣੋ", stop: "ਰੋਕੋ", again: "ਹੋਰ ਸਵਾਲ ਪੁੱਛੋ", type: "ਜਾਂ ਇੱਥੇ ਲਿਖੋ", send: "ਭੇਜੋ", unknown: "ਇਸ ਦਾ ਜਵਾਬ ਮੇਰੇ ਕੋਲ ਨਹੀਂ ਹੈ।", askChild: "ਬੱਚੇ ਨੂੰ ਪੁੱਛੋ", sent: "ਤੁਹਾਡਾ ਸਵਾਲ ਭੇਜ ਦਿੱਤਾ ਹੈ।", waiting: "ਜਵਾਬ ਦੀ ਉਡੀਕ ਹੈ", answered: "ਜਵਾਬ ਆ ਗਿਆ", noGuides: "ਹਾਲੇ ਕੋਈ ਹਦਾਇਤ ਨਹੀਂ ਹੈ।", noRequests: "ਤੁਸੀਂ ਹਾਲੇ ਕੋਈ ਸਵਾਲ ਨਹੀਂ ਭੇਜਿਆ।", micBlocked: "ਮਾਈਕ ਦੀ ਇਜਾਜ਼ਤ ਨਹੀਂ ਮਿਲੀ। ਇਜਾਜ਼ਤ ਦਿਓ ਜਾਂ ਸਵਾਲ ਲਿਖੋ।", retry: "ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰੋ", from: "ਇਸ ਹਦਾਇਤ ਤੋਂ",
    readPaper: "ਕਾਗਜ਼ ਜਾਂ ਬਿੱਲ ਪੜ੍ਹਾਓ", reading: "ਕਾਗਜ਼ ਪੜ੍ਹ ਰਹੇ ਹਾਂ। ਥੋੜ੍ਹਾ ਸਮਾਂ ਲੱਗੇਗਾ", amount: "ਰਕਮ", due: "ਆਖਰੀ ਤਾਰੀਖ",
    warning: "ਸਾਵਧਾਨ! ਇਹ ਧੋਖਾ ਹੋ ਸਕਦਾ ਹੈ। OTP, PIN ਜਾਂ ਪੈਸੇ ਨਾ ਭੇਜੋ। ਪਹਿਲਾਂ ਬੱਚੇ ਨੂੰ ਪੁੱਛੋ।",
    childVideo: "ਬੱਚੇ ਦਾ ਵੀਡੀਓ ਸੁਨੇਹਾ",
  },
  "od-IN": {
    journeySent: "ପଠାଗଲା", journeySeen: "ଦେଖିଲେ", journeyAnswered: "ଉତ୍ତର ଆସିଲା",
    label: "ଓଡ଼ିଆ", greeting: "ନମସ୍କାର", ask: "ପଚାରନ୍ତୁ", guides: "ମୋ ନିର୍ଦ୍ଦେଶ", mine: "ମୋ ପ୍ରଶ୍ନ", tap: "କହିବା ପାଇଁ ଦବାନ୍ତୁ", listening: "କୁହନ୍ତୁ। ସରିଲେ ଦବାନ୍ତୁ", hearing: "ଆପଣଙ୍କ କଥା ବୁଝୁଛି", thinking: "ଉତ୍ତର ଖୋଜୁଛି", youAsked: "ଆପଣ ପଚାରିଲେ", play: "ଉତ୍ତର ଶୁଣନ୍ତୁ", stop: "ବନ୍ଦ କରନ୍ତୁ", again: "ଆଉ ଏକ ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ", type: "କିମ୍ବା ଏଠାରେ ଲେଖନ୍ତୁ", send: "ପଠାନ୍ତୁ", unknown: "ଏହାର ଉତ୍ତର ମୋ ପାଖରେ ନାହିଁ।", askChild: "ପିଲାଙ୍କୁ ପଚାରନ୍ତୁ", sent: "ଆପଣଙ୍କ ପ୍ରଶ୍ନ ପଠାଯାଇଛି।", waiting: "ଉତ୍ତରକୁ ଅପେକ୍ଷା", answered: "ଉତ୍ତର ଆସିଗଲା", noGuides: "ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ନିର୍ଦ୍ଦେଶ ନାହିଁ।", noRequests: "ଆପଣ ଏପର୍ଯ୍ୟନ୍ତ ପ୍ରଶ୍ନ ପଠାଇନାହାନ୍ତି।", micBlocked: "ମାଇକ୍ ଅନୁମତି ମିଳିଲା ନାହିଁ। ଅନୁମତି ଦିଅନ୍ତୁ କିମ୍ବା ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ।", retry: "ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ", from: "ଏହି ନିର୍ଦ୍ଦେଶରୁ",
    readPaper: "କାଗଜ କିମ୍ବା ବିଲ୍ ପଢ଼ାନ୍ତୁ", reading: "କାଗଜ ପଢ଼ୁଛି। ଟିକିଏ ସମୟ ଲାଗିବ", amount: "ଟଙ୍କା ପରିମାଣ", due: "ଶେଷ ତାରିଖ",
    warning: "ସାବଧାନ! ଏହା ଠକେଇ ହୋଇପାରେ। OTP, PIN କିମ୍ବା ଟଙ୍କା ପଠାନ୍ତୁ ନାହିଁ। ପ୍ରଥମେ ପିଲାଙ୍କୁ ପଚାରନ୍ତୁ।",
    childVideo: "ପିଲାଙ୍କ ଭିଡିଓ ବାର୍ତ୍ତା",
  },
  "en-IN": {
    journeySent: "Sent", journeySeen: "Seen", journeyAnswered: "Answered",
    label: "English", greeting: "Namaste", ask: "Ask", guides: "My guides", mine: "My questions",
    tap: "Tap and speak", listening: "Listening. Tap when you finish", hearing: "Understanding your voice", thinking: "Looking for the answer",
    youAsked: "You asked", play: "Listen to the answer", stop: "Stop", again: "Ask another question", type: "Or type it here", send: "Send",
    unknown: "I do not know this one.", askChild: "Ask my child", sent: "Your question has been sent.", waiting: "Waiting for a reply", answered: "Answered",
    noGuides: "No guides yet.", noRequests: "You have not sent any questions.", micBlocked: "The microphone is blocked. Allow it, or type your question.", retry: "Try again", from: "From the guide",
    readPaper: "Read a paper or bill", reading: "Reading the paper. This takes a little while", amount: "Amount", due: "Last date",
    warning: "Careful! This may be a fraud. Do not share an OTP or PIN, or send money. Ask your child first.",
    childVideo: "Video message from your child",
  },
} satisfies Record<Language, Record<string, string>>;

export type Strings = (typeof STRINGS)[Language];
