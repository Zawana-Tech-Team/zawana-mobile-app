import { burmese } from './my.ts';
import { mobileBurmese } from './mobile-my.ts';
const translations = new Map(Object.entries({ ...burmese, ...mobileBurmese }).map(([key, value]) => [key.toLowerCase(), value]));
export function translateText(text: string, language: 'en' | 'my') {
 if (language !== 'my') return text;
 const key = text.trim(); if (!key) return text;
 let translated = translations.get(key.toLowerCase()) ?? translations.get(key.replace(/[.!?…]+$/, '').toLowerCase());
 if (!translated) {
  const hello = key.match(/^Hello, (.+)\.$/), requests = key.match(/^(\d+) requests need your response$/), renewal = key.match(/^(\d+) remaining \+ (\d+) new = (\d+) sessions$/), cheaper = key.match(/^Your replacement costs (.+) less\. This difference will not be refunded\. Do you wish to continue\?$/), page = key.match(/^Page (\d+) of (\d+)$/), date = key.match(/^Date · (.+)$/), remaining = key.match(/^(\d+) unread$/);
  const pending = key.match(/^(\d+) pending actions$/), balance = key.match(/^(\d+) of (\d+) sessions remaining$/);
  if (pending) translated = `ဆောင်ရွက်ရန်ကျန် ${pending[1]} ခု`;
  else if (balance) translated = `စုစုပေါင်း ${balance[2]} ကြိမ်မှ ${balance[1]} ကြိမ်ကျန်ပါသည်`;
  else if (hello) translated = `မင်္ဂလာပါ၊ ${hello[1]}။`;
  else if (requests) translated = `သင်တုံ့ပြန်ရန်လိုအပ်သောတောင်းဆိုချက် ${requests[1]} ခု`;
  else if (renewal) translated = `${renewal[1]} ကြိမ်ကျန် + ${renewal[2]} ကြိမ်အသစ် = ${renewal[3]} ကြိမ်`;
  else if (cheaper) translated = `အစားထိုးဘွတ်ကင်သည် ${cheaper[1]} သက်သာပါသည်။ ဤကွာခြားငွေကို ပြန်အမ်းမည်မဟုတ်ပါ။ ဆက်လက်လုပ်ဆောင်လိုပါသလား။`;
  else if (page) translated = `စာမျက်နှာ ${page[1]} / ${page[2]}`;
  else if (date) translated = `ရက်စွဲ · ${date[1]}`;
  else if (remaining) translated = `မဖတ်ရသေးသော ${remaining[1]} ခု`;
 }
 return (text.match(/^\s*/)?.[0] ?? '') + (translated ?? key) + (text.match(/\s*$/)?.[0] ?? '');
}
