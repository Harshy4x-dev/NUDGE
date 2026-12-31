const $=q=>document.querySelector(q);
let S={},typed;try{S=JSON.parse(localStorage.nudge||'{}')}catch(e){}
if(S.v2)location.replace('index.html#in');
const save=()=>{try{localStorage.nudge=JSON.stringify(S)}catch(e){}};
const say=t=>{const o=$('#toast');o.textContent=t;o.classList.add('show');clearTimeout(o._h);o._h=setTimeout(()=>o.classList.remove('show'),3500)};
function type(el,t){if(!el)return;clearInterval(el._t);const k=el.tagName=='TEXTAREA'?'value':'textContent';if(matchMedia('(prefers-reduced-motion:reduce)').matches){el[k]=t;return}let i=0;const n=Math.max(1,Math.ceil(t.length/90)),end=()=>{clearInterval(el._t);el[k]=t;el.classList.remove('typing');el.onfocus=null};el[k]='';el.classList.add('typing');el.onfocus=end;el._t=setInterval(()=>{i+=n;el[k]=t.slice(0,i);if(i>=t.length)end()},35)}
const LOGO=$('#logo').innerHTML,auth=$('#auth');let am='in',code='',tries=0,left=0,next='';$('#splash').insertAdjacentHTML('afterbegin',LOGO);setTimeout(()=>$('#splash').classList.add('out'),1600);
const T={in:['Welcome back','Sign in'],up:['Create account','Continue'],reset:['Reset password','Send code'],otp:['Enter code','Verify'],new:['New password','Save']};
const field2=(id,type,ac,ph)=>`<input id="${id}" name="${id}" type="${type}" autocomplete="${ac}" placeholder="${ph}" aria-label="${ph}">`;
function newCode(){code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1e6).padStart(6,'0');tries=0;left=30}
function gate(){auth.hidden=!!S.v2;document.querySelectorAll('header,nav,main').forEach(x=>x.inert=!S.v2);if(S.v2)return;
let b='';if(am=='up')b+=field2('an','text','name','Full name');if(['in','up','reset'].includes(am))b+=field2('ae','email',am=='in'?'username':'email','Email');
if(['in','up','new'].includes(am))b+=field2('ap','password',am=='in'?'current-password':'new-password','Password')+'<button type="button" data-g="show">Show password</button>';
if(am=='otp')b=`<div class="otp"><input id="otp" name="otp" inputmode="numeric" autocomplete="one-time-code" aria-label="6-digit code"><span aria-hidden="true">${'<i></i>'.repeat(6)}</span></div><button type="button" data-g="copy">Demo code ${code} · Copy</button><button type="button" id="resend" data-g="resend">Resend</button>`;
auth.innerHTML=`<form class="card box" novalidate>${LOGO}<h1></h1>${b}<small id="msg" role="alert"></small><button type="button" class="go" data-g="ok">${T[am][1]}</button>${am=='in'?'<button type="button" data-g="up">Create account</button><button type="button" data-g="reset">Forgot password?</button>':'<button type="button" data-g="in">Back</button>'}<small>Demo · nothing is sent</small></form>`;
type(auth.querySelector('h1'),T[am][0]);if(am=='otp')$('#otp').focus()}
const msg=t=>$('#msg').textContent=t;
function enter(){S.v2=true;save();location.href='index.html#in'}
function check(){const v=$('#otp').value;if(v.length<6)return msg('Enter all 6 digits.');if(!code)return msg('Resend the code.');if(v!=code){if(++tries>=5)code='';return msg(code?'Wrong code. Try again.':'Too many tries. Resend the code.')}if(next=='new'){am='new';next='';return gate()}enter()}
auth.onclick=e=>{const g=e.target.dataset.g;if(!g)return;
if(g=='show'){const i=$('#ap'),h=i.type=='password';i.type=h?'text':'password';e.target.textContent=h?'Hide password':'Show password';return}
if(g=='copy'){navigator.clipboard?.writeText(code).then(()=>say('Code copied'),()=>say('Copy blocked. Type the code.'));return}
if(g=='resend'){if(left>0)return;newCode();return gate()}
if(g!='ok'){am=g;next='';return gate()}
if(am=='otp')return check();
const em=$('#ae'),pw=$('#ap'),bad=(el,t)=>{el.classList.add('bad');el.focus();msg(t)};
if(am=='up'&&!$('#an').value.trim())return bad($('#an'),'Enter your name.');
if(em&&!/^\S+@\S+\.\S+$/.test(em.value))return bad(em,'Enter a valid email.');
if(pw&&pw.value.length<8)return bad(pw,'Use 8+ characters.');
if(am=='new')return enter();
next=am=='reset'?'new':'';am='otp';newCode();gate()};
auth.addEventListener('input',e=>{const i=e.target;i.classList.remove('bad');
if(i.id=='otp'){i.value=i.value.replace(/\D/g,'').slice(0,6);auth.querySelectorAll('.otp i').forEach((b,n)=>b.textContent=i.value[n]||'');msg('');if(i.value.length==6)check();return}
i.classList.toggle('ok',i.id=='ae'?/^\S+@\S+\.\S+$/.test(i.value):i.id=='ap'?i.value.length>=8:!!i.value.trim())});
auth.onsubmit=e=>e.preventDefault();
auth.onkeydown=e=>{if(e.key=='Enter'&&e.target.tagName=='INPUT'){e.preventDefault();auth.querySelector('[data-g=ok]').click()}};
setInterval(()=>{const r=$('#resend');if(!r)return;if(left>0)left--;r.disabled=left>0;r.textContent=left>0?'Resend in '+left+'s':'Resend code'},1000);
gate();
