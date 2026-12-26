import {mount} from './widget.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
const app=initializeApp({
  apiKey: "AIzaSyAz_nKQyKlaaTkMefIFVPMvadkeeTHUPws",
  authDomain: "doha-private-apps.firebaseapp.com",
  projectId: "doha-private-apps",
  storageBucket: "doha-private-apps.firebasestorage.app",
  messagingSenderId: "827939085141",
  appId: "1:827939085141:web:14aa2b6f6f2d27d4abeddc"
},'isgvf-iqamah');
try{initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider('6Lf5FVEuAAAAABchOO3YOtlknrB-GJ7luZVpdyao'),isTokenAutoRefreshEnabled:true});}catch{console.warn('App Check could not initialize.');}
const auth=getAuth(app);
const owner='r2a6UAgZWhgIAfMVHbhaUHpFvwJ2';
const $=id=>document.getElementById(id);
let stop=null,version=0;
function message(text){$('loginmsg').textContent=text;}
const authError=()=>{if($('widget').hidden){$('form').hidden=true;message('خدمة الدخول مش متاحة دلوقتي. جرّب تحدّث الصفحة.');}};
const authWait=setTimeout(authError,11000);
onAuthStateChanged(auth,async user=>{
 clearTimeout(authWait);
 const v=++version;
 if(stop){stop();stop=null;}
 $('widget').hidden=true;$('signin').hidden=false;$('form').hidden=!!user;
 $('out').hidden=!user;
 if(!user){message('');return;}
 if(user.uid!==owner){message('التطبيق خاص. سجّل خروج وادخل بالحساب الصحيح.');return;}
 message('جاري تحميل جدول المسجد…');
 try{
  const response=await fetch('./iqamah-2026.json');
  if(!response.ok) throw new Error('No timetable');
  const days=await response.json();
  if(v!==version||auth.currentUser?.uid!==owner) return;
  stop=mount(days);$('signin').hidden=true;$('widget').hidden=false;message('');
 } catch{if(v===version) message('الجدول ما اتحمّلش. جرّب تحدّث الصفحة.');}
},authError);
$('form').addEventListener('submit',async event=>{
 event.preventDefault();$('in').disabled=true;message('جاري تسجيل الدخول…');
 try{await signInWithEmailAndPassword(auth,$('email').value.trim(),$('password').value);$('password').value='';}
 catch(err){const invalid=new Set(['auth/invalid-credential','auth/invalid-email','auth/user-not-found','auth/wrong-password']);message(invalid.has(err.code)?'البريد الإلكتروني أو كلمة السر مش صح.':'الدخول ما تمّش. جرّب تاني.');}
 finally{$('in').disabled=false;}
});
$('out').addEventListener('click',async()=>{try{await signOut(auth);}catch{if(!$('widget').hidden)return;message('الخروج ما تمّش. جرّب تاني.');}});
