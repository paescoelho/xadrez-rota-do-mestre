/* v140 · Idiomas: Português (Brasil) e Español.
   Detecta a primeira língua do aparelho (navigator.languages[0]); "es-*" liga o espanhol, o resto fica em pt-BR.
   A escolha manual do jogador vale sempre (localStorage rdm_lang / rdm_flag).
   A tradução é feita na tela: cada texto em português é trocado pelo equivalente do dicionário (data/es.json),
   frase inteira primeiro e depois trechos; o código do jogo continua lendo o texto original em português
   (textContent, innerText, data e getAttribute devolvem o original), para nada que dependa do texto quebrar. */
(function(){
'use strict';
var W=window,DOC=document,LS={get:function(k){try{return localStorage.getItem(k);}catch(e){return null;}},set:function(k,v){try{localStorage.setItem(k,v);}catch(e){}}};
var FLAGS=['MX','CO','ES','AR','PE','VE'];
var NAMES={MX:'México',CO:'Colombia',ES:'España',AR:'Argentina',PE:'Perú',VE:'Venezuela'};
function detect(){
  var l=LS.get('rdm_lang'),f=LS.get('rdm_flag');
  if(l==='pt'||l==='es')return{lang:l,flag:f||''};
  var ls=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||navigator.userLanguage||'']);
  var first=String(ls[0]||'').replace('_','-');
  if(/^es(-|$)/i.test(first)){var r=(first.split('-')[1]||'').toUpperCase();return{lang:'es',flag:FLAGS.indexOf(r)>=0?r:''};}
  return{lang:'pt',flag:''};
}
var st=detect(),lang=st.lang,flag=st.flag,dict=null,dictUrl=null,loading=null,active=false;
DOC.documentElement.lang=lang==='es'?'es':'pt-BR';

/* ---------- descritores nativos (o motor usa estes; o jogo passa a ver o original) ---------- */
var dTC=Object.getOwnPropertyDescriptor(Node.prototype,'textContent');
var dIT=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'innerText');
var dCD=Object.getOwnPropertyDescriptor(CharacterData.prototype,'data');
var dNV=Object.getOwnPropertyDescriptor(Node.prototype,'nodeValue');
var nGA=Element.prototype.getAttribute,nSA=Element.prototype.setAttribute;
function rd(t){return dCD.get.call(t);}
function wr(t,v){dCD.set.call(t,v);}

/* ---------- textos do carregador (antes do dicionário chegar) ---------- */
var BOOT=Object.assign(Object.create(null),{'Preparando o tabuleiro…':'Preparando el tablero…','Abrindo…':'Abriendo…','Não foi possível carregar o jogo. Verifique a internet e toque para tentar de novo.':'No se pudo cargar el juego. Revisa la conexión y toca para intentarlo de nuevo.','Rota do Mestre':'La Ruta del Maestro'});

/* ---------- índice do dicionário ---------- */
var EX=null,FR=null;
function buildIndex(d){
  EX=Object.assign(Object.create(null),d);FR=Object.create(null);
  for(var k in EX){if(k.length<5||k.indexOf(' ')<0)continue;var h=k.slice(0,2);(FR[h]||(FR[h]=[])).push(k);}
  for(var h in FR)FR[h].sort(function(a,b){return b.length-a.length;});
}
var LET=/[A-Za-zÀ-ÖØ-öø-ÿ0-9]/;
/* palavras soltas (o que sobra entre os trechos dinâmicos: nomes de peças, ligações, nomes de aberturas) */
var TOK=[['Variante da Troca','Variante del Cambio'],['da Troca','del Cambio'],['Gambito da Dama','Gambito de Dama'],['Índia do Rei','India de Rey'],['Índia da Dama','India de Dama'],['Defesa Índia','Defensa India'],['Jogo Aberto','Juego Abierto'],['Abertura','Apertura'],['Defesa','Defensa'],['Recusado','Rehusado'],['Aceito','Aceptado'],['Clássica','Clásica'],['Clássico','Clásico'],['Espanhola','Española'],['Linha','Línea'],['Peão','Peón'],['peão','peón'],['Peões','Peones'],['peões','peones'],['Fechada','Cerrada'],['Fianqueto','Fianchetto'],['Avanço','Avance'],['Aberta','Abierta'],['Cavalos','Caballos'],['cavalos','caballos'],['Cavalo','Caballo'],['cavalo','caballo'],['Bispos','Alfiles'],['bispos','alfiles'],['Bispo','Alfil'],['bispo','alfil'],['Escocês','Escocés'],['Catalã','Catalana'],['Quatro','Cuatro'],['Polonesa','Polaca'],['Antiga','Antigua'],['Russa','Rusa'],['Ouriço','Erizo'],['Três','Tres'],['Dois','Dos'],['Duas','Dos'],['Alemã','Alemana'],['Índia','India'],['Jogo','Juego'],['Rei','Rey'],['rei','rey'],['Troca','Cambia'],['troca','cambio'],['Torres','Torres'],['Brancas','Blancas'],['Pretas','Negras'],['brancas','blancas'],['pretas','negras'],['Brancos','Blancos'],['Pretos','Negros'],['Xeque-mate','Jaque mate'],['xeque-mate','jaque mate'],['Xeque','Jaque'],['xeque','jaque'],['lances','jugadas'],['lance','jugada'],['Lance','Jugada'],['Lances','Jugadas'],['peça','pieza'],['peças','piezas'],['Peça','Pieza'],['Peças','Piezas'],['casa','casilla'],['casas','casillas'],['partidas','partidas'],['vitória','victoria'],['vitórias','victorias'],['derrota','derrota'],['empate','tablas'],['Empate','Tablas'],['você','tú'],['Você','Tú'],['não','no'],['Não','No'],['também','también'],['então','entonces'],['ainda','todavía'],['até','hasta'],['seu','tu'],['sua','tu'],['seus','tus'],['suas','tus'],['dele','del rival'],['dela','del rival'],['ameaça','amenaza'],['ameaçad','amenazad'],['adversário','rival'],['adversária','rival'],['Adversário','Rival'],['janeiro','enero'],['fevereiro','febrero'],['março','marzo'],['abril','abril'],['maio','mayo'],['junho','junio'],['julho','julio'],['agosto','agosto'],['setembro','septiembre'],['outubro','octubre'],['novembro','noviembre'],['dezembro','diciembre'],['dias','días'],['dia','día'],['meses','meses'],['mês','mes'],['horas','horas'],['minutos','minutos'],['segundos','segundos'],['hoje','hoy'],['ontem','ayer'],['agora','ahora']];
var SMALL=[['O','El'],['A','La'],['Os','Los'],['As','Las'],['dos','de los'],['das','de las'],['do','del'],['da','de la'],['no','en el'],['na','en la'],['nos','en los'],['nas','en las'],['em','en'],['e','y'],['ou','o'],['com','con'],['um','un'],['uma','una'],['o','el'],['os','los'],['as','las'],['à','a la'],['ao','al'],['pela','por la'],['pelo','por el'],['para','para'],['sem','sin']];
var PTMARK=/[ãõçêâÃÕÇÊÂ]|\b(você|não|lance|lances|peça|peças|jogo|vitória|seu|sua|dele|xeque|Brancas|Pretas|Abertura|Defesa|Aula|aula|Treino|treino|Jogue|jogue|Toque|toque|Nível|nível|vez|em|do|da|dos|das)\b/;
function wb(s,i,k){/* limites de palavra */
  if(LET.test(k[0])&&i>0&&LET.test(s[i-1]))return false;
  var e=i+k.length;
  if(LET.test(k[k.length-1])&&e<s.length&&LET.test(s[e])){
    /* radicais como "ameaçad" + o/a */
    if(/(ad|id)$/.test(k)&&/^[oa]s?(?![A-Za-zÀ-ÿ])/.test(s.slice(e)))return true;
    return false;}
  return true;}
function tokPass(seg,force){
  var pt=force||PTMARK.test(seg),n=0,out=seg;
  out=repl(out,TOK,function(){n++;});
  if(pt||n){
    /* palavras soltas que existem no dicionário (só em texto que já se sabe estar em português) */
    out=out.replace(/[A-Za-zÀ-ÿ]{3,}/g,function(w,i,str){var v=EX[w];return (v!==undefined&&v.indexOf(' ')<0)?v:w;});
    out=repl(out,SMALL,null);}
  return out;
}
function repl(s,list,cb){
  for(var i=0;i<list.length;i++){var k=list[i][0],v=list[i][1],p=0,r='',j;
    if(s.indexOf(k)<0)continue;
    while((j=s.indexOf(k,p))>=0){if(wb(s,j,k)){r+=s.slice(p,j)+v;p=j+k.length;if(cb)cb();}else{r+=s.slice(p,j+1);p=j+1;}}
    s=r+s.slice(p);}
  return s;
}
var VERM={janeiro:'enero',fevereiro:'febrero','março':'marzo',abril:'abril',maio:'mayo',junho:'junio',julho:'julio',agosto:'agosto',setembro:'septiembre',outubro:'octubre',novembro:'noviembre',dezembro:'diciembre'};
var QRULE=/^O que (o|a) (.+?) dele está ameaçando\?$/;
var SHORTM={jan:'ene',fev:'feb',mar:'mar',abr:'abr',mai:'may',jun:'jun',jul:'jul',ago:'ago',set:'sept',out:'oct',nov:'nov',dez:'dic'};
function rules(s){
  var m;
  if((m=QRULE.exec(s)))return'¿Qué está amenazando su '+tokPass(m[2],true)+'?';
  if((m=/^(\d+) eixos?$/.exec(s)))return m[1]+(m[1]==='1'?' eje':' ejes');
  if((m=/^Versão:\s*(.+)$/.exec(s)))return'Versión: '+m[1];
  if((m=/^Versão de (\d+) de ([a-zç]+) de (\d{4})$/.exec(s)))return'Versión del '+m[1]+' de '+(VERM[m[2]]||m[2])+' de '+m[3];
  if((m=/^(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)(\.?)(\s*\d{0,4})$/.exec(s)))return SHORTM[m[1]]+m[2]+m[3];
  return null;
}
var SAN=/(^|[\s(.…])B(x?[a-h][1-8][+#!?]*)/g;/* bispo: B → A (notação espanhola) */
function core(s){
  if(EX[s]!==undefined)return EX[s];
  var r=rules(s);if(r!==null)return r;
  /* trechos: escolhe o conjunto de frases conhecidas que cobre mais texto (programação dinâmica) */
  var n=s.length,best=new Array(n+1),pick=new Array(n+1);best[n]=0;
  for(var i=n-1;i>=0;i--){
    best[i]=best[i+1];pick[i]=null;
    var c=FR[s.slice(i,i+2)];
    if(c)for(var j=0;j<c.length;j++){var k=c[j];
      if(k.length+best[i+k.length]>best[i]&&s.startsWith(k,i)&&wb(s,i,k)){best[i]=k.length+best[i+k.length];pick[i]=k;}}
  }
  if(!best[0])return tokPass(s,false);
  var out='',buf='';
  for(var i=0;i<n;){var k=pick[i];
    if(k&&best[i]===k.length+best[i+k.length]){if(buf){out+=tokPass(buf,true);buf='';}out+=EX[k];i+=k.length;}
    else{buf+=s[i];i++;}}
  if(buf)out+=tokPass(buf,true);
  return out;
}
var cache=new Map();
function tr(s){
  if(!s||!/[A-Za-zÀ-ÿ]/.test(s))return s;
  var mm=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),a=mm[1],b=mm[2],z=mm[3];
  var bn=b.replace(/\s+/g,' ');
  var hv=cache.get(bn);
  if(hv===undefined){
    if(!EX){var bt=BOOT[bn];return bt?a+bt+z:s;}
    hv=core(bn).replace(SAN,'$1A$2');
    if(cache.size>20000)cache.clear();cache.set(bn,hv);
  }
  return hv===bn?s:a+hv+z;
}

/* ---------- aplicação na tela ---------- */
var TXT=new Map();/* nó de texto → {s: original, o: traduzido} */
var ATT=new Map();/* elemento → {atributo: {s,o}} */
var ATTRS=['aria-label','title','placeholder','alt'];
var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1,CODE:1,PRE:1};
function skipEl(el){
  for(var e=el;e&&e.nodeType===1;e=e.parentNode){if(SKIP[e.nodeName]||e.isContentEditable||(e.classList&&e.classList.contains('notranslate'))||(e.hasAttribute&&e.hasAttribute('data-no-tr')))return true;}
  return false;
}
function doText(t){
  if(!active)return;
  var cur=rd(t),rec=TXT.get(t);
  if(rec&&cur===rec.o)return;
  var src=cur,o=tr(src);
  if(o===src){if(rec)TXT.delete(t);return;}
  if(t.parentNode&&skipEl(t.parentNode))return;
  TXT.set(t,{s:src,o:o});wr(t,o);
}
function doAttrs(el){
  if(!active||!el.getAttribute)return;
  for(var i=0;i<ATTRS.length;i++){var a=ATTRS[i],v=nGA.call(el,a);if(v==null)continue;
    var m=ATT.get(el),r=m&&m[a];if(r&&v===r.o)continue;
    var o=tr(v);if(o===v){if(r)delete m[a];continue;}
    if(!m){m={};ATT.set(el,m);}m[a]={s:v,o:o};nSA.call(el,a,o);}
}

/* título do menu: as letras de XADREZ são animadas uma a uma; em espanhol vira AJEDREZ (7 letras, mesmo ritmo) */
var TITLES=new Map();
function doTitle(el){
  if(!active||!el.classList||!el.classList.contains('mtitle')||TITLES.has(el))return;
  var sp=el.children;if(sp.length!==6)return;var w='';for(var i=0;i<6;i++)w+=dTC.get.call(sp[i]);if(w!=='XADREZ')return;
  TITLES.set(el,el.innerHTML);var h='',W2='AJEDREZ';
  for(var i=0;i<7;i++)h+='<span style="animation-delay:'+(0.15+i*0.09).toFixed(2)+'s,'+(1.6+i*0.13).toFixed(2)+'s,'+(i*0.2).toFixed(1)+'s">'+W2[i]+'</span>';
  el.innerHTML=h;
}
function undoTitles(){TITLES.forEach(function(h,el){if(el.isConnected)el.innerHTML=h;});TITLES.clear();}
function walk(root){
  if(!root)return;
  if(root.nodeType===3){doText(root);return;}
  if(root.nodeType!==1&&root.nodeType!==11&&root.nodeType!==9)return;
  if(root.nodeType===1){if(root.nodeName==='TEXTAREA'&&!root.hasAttribute('data-no-tr'))doAttrs(root);/* v143: dica do campo de texto também é traduzida (o conteúdo digitado não) */
    if(skipEl(root))return;doAttrs(root);doTitle(root);}
  var tw=DOC.createTreeWalker(root,5,{acceptNode:function(n){
    if(n.nodeType===1&&n.nodeName==='TEXTAREA'&&!n.hasAttribute('data-no-tr'))doAttrs(n);
    if(n.nodeType===1&&(SKIP[n.nodeName]||n.isContentEditable||n.hasAttribute('data-no-tr')))return 2;/* rejeita o ramo */
    return 1;}}),n;
  while((n=tw.nextNode())){if(n.nodeType===3)doText(n);else{doAttrs(n);if(n.className==='mtitle')doTitle(n);}}
}
var obs=null,pend=[],sched=false;
function flush(){sched=false;var l=pend;pend=[];for(var i=0;i<l.length;i++)walk(l[i]);}
function onMut(ms){
  if(!active)return;
  for(var i=0;i<ms.length;i++){var m=ms[i];
    if(m.type==='characterData')pend.push(m.target);
    else if(m.type==='attributes')pend.push(m.target);
    else for(var j=0;j<m.addedNodes.length;j++)pend.push(m.addedNodes[j]);}
  flush();/* já na própria microtarefa do observador: evita piscar em português */
}
function startObs(){
  if(obs)return;
  obs=new MutationObserver(onMut);
  obs.observe(DOC.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
}
function restore(){
  undoTitles();
  TXT.forEach(function(r,t){if(rd(t)===r.o)wr(t,r.s);});TXT.clear();
  ATT.forEach(function(m,el){for(var a in m)if(nGA.call(el,a)===m[a].o)nSA.call(el,a,m[a].s);});ATT.clear();
  cache.clear();
}
function gc(){TXT.forEach(function(r,t){if(!t.isConnected)TXT.delete(t);});ATT.forEach(function(m,el){if(!el.isConnected)ATT.delete(el);});}
setInterval(gc,30000);

/* ---------- o jogo continua lendo o original ---------- */
function origOf(t){var r=TXT.get(t);var c=rd(t);return r&&c===r.o?r.s:c;}
function hasTr(){return TXT.size>0;}
Object.defineProperty(Node.prototype,'textContent',{configurable:true,enumerable:dTC.enumerable,
  get:function(){
    if(!hasTr())return dTC.get.call(this);
    if(this.nodeType===3)return origOf(this);
    if(this.nodeType!==1&&this.nodeType!==11&&this.nodeType!==9)return dTC.get.call(this);
    if(this.nodeType===1&&(this.nodeName==='STYLE'||this.nodeName==='SCRIPT'))return dTC.get.call(this);
    var tw=DOC.createTreeWalker(this,4,null),n,s='';while((n=tw.nextNode()))s+=origOf(n);return s;},
  set:function(v){dTC.set.call(this,v);}});
if(dIT)Object.defineProperty(HTMLElement.prototype,'innerText',{configurable:true,enumerable:dIT.enumerable,
  get:function(){var s=dIT.get.call(this);if(!hasTr())return s;
    var tw=DOC.createTreeWalker(this,4,null),n,p=0;
    while((n=tw.nextNode())){var r=TXT.get(n);if(!r||rd(n)!==r.o)continue;var o=r.o.trim(),j=s.indexOf(o,p);if(j<0)continue;s=s.slice(0,j)+r.s.trim()+s.slice(j+o.length);p=j+r.s.trim().length;}
    return s;},
  set:function(v){dIT.set.call(this,v);}});
Object.defineProperty(CharacterData.prototype,'data',{configurable:true,enumerable:dCD.enumerable,
  get:function(){return this.nodeType===3&&hasTr()?origOf(this):rd(this);},set:function(v){wr(this,v);}});
Object.defineProperty(Node.prototype,'nodeValue',{configurable:true,enumerable:dNV.enumerable,
  get:function(){return this.nodeType===3&&hasTr()?origOf(this):dNV.get.call(this);},set:function(v){dNV.set.call(this,v);}});
Element.prototype.getAttribute=function(a){var v=nGA.call(this,a);if(v!=null&&ATT.size){var m=ATT.get(this);if(m&&m[a]&&m[a].o===v)return m[a].s;}return v;};

/* ---------- caixas do navegador e datas ---------- */
['alert','confirm','prompt'].forEach(function(f){var o=W[f];if(!o)return;W[f]=function(msg){var a=[].slice.call(arguments);if(active&&typeof msg==='string')a[0]=tr(msg);return o.apply(W,a);};});
function loc(l){return active&&(l===undefined||/^pt/i.test(String(l)))?'es'+(flag?'-'+flag:''):l;}
['toLocaleDateString','toLocaleTimeString','toLocaleString'].forEach(function(f){var o=Date.prototype[f];Date.prototype[f]=function(l,op){return o.call(this,loc(l),op);};});

/* ---------- carregar o dicionário ---------- */
function setDict(d){if(!d||EX)return;buildIndex(d);dict=d;if(lang==='es')activate();}
function loadDict(){
  if(EX)return Promise.resolve();
  if(W.XI18N_ES){setDict(W.XI18N_ES);return Promise.resolve();}
  if(loading)return loading;
  var u=dictUrl||W.XI18N_URL;if(!u)return Promise.reject(new Error('sem dicionário'));
  loading=fetch(u).then(function(r){if(!r.ok)throw new Error('dicionário '+r.status);return r.json();}).then(setDict).catch(function(e){loading=null;throw e;});
  return loading;
}
function activate(){
  active=true;DOC.documentElement.lang='es';startObs();walk(DOC.documentElement);
  if(DOC.title)DOC.title=tr(DOC.title);paint();
}
function deactivate(){active=false;restore();DOC.documentElement.lang='pt-BR';paint();}

/* ---------- seletor de idioma (canto inferior direito) ---------- */
function svgFlag(c){
  var k='<svg viewBox="0 0 36 36" aria-hidden="true"><defs><clipPath id="rdmc'+c+'"><circle cx="18" cy="18" r="18"/></clipPath></defs><g clip-path="url(#rdmc'+c+')">';
  var star=function(x,y,r){var p='';for(var i=0;i<10;i++){var a=Math.PI/5*i-Math.PI/2,rr=i%2?r*.42:r;p+=(i?'L':'M')+(x+rr*Math.cos(a)).toFixed(2)+' '+(y+rr*Math.sin(a)).toFixed(2);}return'<path d="'+p+'Z" fill="#fff"/>';};
  switch(c){
    case'BR':k+='<rect width="36" height="36" fill="#009c3b"/><path d="M18 5 33 18 18 31 3 18Z" fill="#ffdf00"/><circle cx="18" cy="18" r="7.2" fill="#002776"/><path d="M10.9 16.6c4.6-1 9.6-.3 14 2.1l-.4 1.3c-4.3-2.3-9-3-13.4-2Z" fill="#fff"/>';break;
    case'MX':k+='<rect width="12" height="36" fill="#006847"/><rect x="12" width="12" height="36" fill="#fff"/><rect x="24" width="12" height="36" fill="#ce1126"/><ellipse cx="18" cy="18.6" rx="3.4" ry="3" fill="#8c5a2b"/><path d="M14.6 20.6c2 1.6 4.8 1.6 6.8 0" stroke="#3a7d34" stroke-width="1.1" fill="none"/>';break;
    case'CO':k+='<rect width="36" height="18" fill="#fcd116"/><rect y="18" width="36" height="9" fill="#003893"/><rect y="27" width="36" height="9" fill="#ce1126"/>';break;
    case'ES':k+='<rect width="36" height="36" fill="#c60b1e"/><rect y="9" width="36" height="18" fill="#ffc400"/><rect x="9" y="13.5" width="5" height="9" rx="1.6" fill="#c60b1e" opacity=".85"/>';break;
    case'AR':k+='<rect width="36" height="12" fill="#74acdf"/><rect y="12" width="36" height="12" fill="#fff"/><rect y="24" width="36" height="12" fill="#74acdf"/><circle cx="18" cy="18" r="3.3" fill="#f6b40e" stroke="#85340a" stroke-width=".5"/>';break;
    case'PE':k+='<rect width="12" height="36" fill="#d91023"/><rect x="12" width="12" height="36" fill="#fff"/><rect x="24" width="12" height="36" fill="#d91023"/>';break;
    case'VE':k+='<rect width="36" height="12" fill="#ffcc00"/><rect y="12" width="36" height="12" fill="#00247d"/><rect y="24" width="36" height="12" fill="#cf142b"/>';
      for(var i=0;i<8;i++){var a=Math.PI*(0.15+0.7*i/7);k+=star(18-7.4*Math.cos(a),21.5-7.4*Math.sin(a),1.15);}break;
    default:k+='<rect width="36" height="36" fill="#14181e"/><text x="18" y="23" text-anchor="middle" font-family="Georgia,serif" font-size="13" font-weight="700" fill="#f3d98c">ES</text>';
  }
  return k+'</g><circle cx="18" cy="18" r="17.4" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="1"/></svg>';
}
var ui=null,btn=null,pop=null;
function css(){
  var s=DOC.createElement('style');s.id='rdm-lang-css';
  s.textContent='#rdm-lang{position:fixed;right:calc(10px + env(safe-area-inset-right));bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483000;font:14px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}'+
  '#rdm-lang .rl-b{width:34px;height:34px;padding:2px;border-radius:50%;border:1px solid rgba(243,217,140,.55);background:rgba(11,13,16,.72);box-shadow:0 4px 14px rgba(0,0,0,.45);cursor:pointer;display:block;transition:transform .18s ease,opacity .2s;opacity:.88;-webkit-tap-highlight-color:transparent;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}'+
  '#rdm-lang .rl-b:hover,#rdm-lang .rl-b:focus-visible{opacity:1;transform:scale(1.07);outline:none}#rdm-lang .rl-b svg{width:100%;height:100%;display:block}'+
  '#rdm-lang .rl-p{position:absolute;right:0;bottom:44px;min-width:254px;padding:12px;border-radius:14px;background:rgba(15,18,23,.97);border:1px solid rgba(243,217,140,.3);box-shadow:0 14px 40px rgba(0,0,0,.6);color:#e8e2d0;transform-origin:100% 100%;animation:rlIn .16s ease-out}'+
  '@keyframes rlIn{from{opacity:0;transform:translateY(6px) scale(.97)}to{opacity:1;transform:none}}'+
  '#rdm-lang .rl-h{font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#b9a26a;margin:0 2px 8px}'+
  '#rdm-lang .rl-o{display:flex;align-items:center;gap:10px;width:100%;padding:8px;border:0;border-radius:10px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}'+
  '#rdm-lang .rl-o:hover{background:rgba(243,217,140,.08)}#rdm-lang .rl-o.on{background:rgba(243,217,140,.14);box-shadow:inset 0 0 0 1px rgba(243,217,140,.35)}'+
  '#rdm-lang .rl-o svg{width:24px;height:24px;flex:none}#rdm-lang .rl-o small{display:block;color:#8f978f;font-size:11.5px}'+
  '#rdm-lang .rl-f{display:flex;gap:5px;flex-wrap:nowrap;padding:4px 0 2px 40px}#rdm-lang .rl-f button{width:26px;height:26px;box-sizing:border-box;flex:none;padding:0;border-radius:50%;border:1px solid transparent;background:none;cursor:pointer;opacity:.7;transition:opacity .15s,transform .15s}'+
  '#rdm-lang .rl-f button:hover{opacity:1;transform:scale(1.08)}#rdm-lang .rl-f button.on{opacity:1;border-color:#f3d98c}#rdm-lang .rl-f svg{width:100%;height:100%;display:block}'+
  '#rdm-lang.rl-hide{display:none}';
  DOC.head.appendChild(s);
}
function curFlag(){return lang==='es'?(flag||'XX'):'BR';}
function paint(){
  if(!btn)return;
  btn.innerHTML=svgFlag(curFlag());
  var lab=lang==='es'?'Idioma: español'+(flag?' ('+NAMES[flag]+')':'')+'. Toca para cambiar':'Idioma: português (Brasil). Toque para trocar';
  nSA.call(btn,'aria-label',lab);nSA.call(btn,'title',lab);
  if(pop)openPop(true);
}
function setLang(l,f){
  if(f!==undefined)flag=f;
  LS.set('rdm_lang',l);LS.set('rdm_flag',flag||'');
  if(l===lang&&(l==='pt'||EX)){if(l==='es')activate();else paint();return;}
  lang=l;
  if(l==='pt'){deactivate();return;}
  paint();
  loadDict().then(function(){activate();}).catch(function(){lang='pt';LS.set('rdm_lang','pt');paint();});
}
function openPop(re){
  if(pop&&!re){closePop();return;}
  if(pop)pop.remove();
  pop=DOC.createElement('div');pop.className='rl-p';pop.setAttribute('data-no-tr','');pop.setAttribute('role','dialog');
  var es=lang==='es';
  var h='<div class="rl-h">'+(es?'Idioma':'Idioma')+'</div>'+
    '<button class="rl-o'+(es?'':' on')+'" data-l="pt">'+svgFlag('BR')+'<span>Português<small>Brasil</small></span></button>'+
    '<button class="rl-o'+(es?' on':'')+'" data-l="es">'+svgFlag(flag||'XX')+'<span>Español<small>'+(flag?NAMES[flag]:'Internacional')+'</small></span></button>'+
    '<div class="rl-f" aria-label="Bandera">';
  for(var i=0;i<FLAGS.length;i++)h+='<button data-f="'+FLAGS[i]+'" class="'+(es&&flag===FLAGS[i]?'on':'')+'" title="'+NAMES[FLAGS[i]]+'" aria-label="Español · '+NAMES[FLAGS[i]]+'">'+svgFlag(FLAGS[i])+'</button>';
  pop.innerHTML=h+'</div>';
  pop.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;e.stopPropagation();
    if(b.dataset.l)setLang(b.dataset.l,b.dataset.l==='es'?flag:undefined);
    else if(b.dataset.f)setLang('es',b.dataset.f);
    setTimeout(closePop,140);});
  ui.appendChild(pop);
}
function closePop(){if(pop){pop.remove();pop=null;}}
function mount(){
  if(ui||!DOC.body)return;
  css();ui=DOC.createElement('div');ui.id='rdm-lang';ui.setAttribute('data-no-tr','');ui.className='notranslate';
  btn=DOC.createElement('button');btn.className='rl-b';btn.type='button';
  btn.addEventListener('click',function(e){e.stopPropagation();openPop();});
  ui.appendChild(btn);DOC.body.appendChild(ui);paint();
  DOC.addEventListener('click',function(e){if(pop&&!ui.contains(e.target))closePop();},true);
  DOC.addEventListener('keydown',function(e){if(e.key==='Escape')closePop();});
  /* não cobre o tabuleiro nem a abertura em vídeo: some enquanto houver um tabuleiro ou a intro na tela */
  var chk=function(){var vis=false,l=DOC.querySelectorAll('.board,#boot,.intro');
    for(var i=0;i<l.length&&!vis;i++){var r=l[i].getBoundingClientRect();vis=r.height>(l[i].classList.contains('board')?200:0)&&r.bottom>0&&r.top<innerHeight;}
    ui.classList.toggle('rl-hide',vis);if(vis)closePop();};
  setInterval(chk,700);chk();
}
if(DOC.body)mount();else DOC.addEventListener('DOMContentLoaded',mount);
if(lang==='es'){active=true;startObs();if(W.XI18N_ES)setDict(W.XI18N_ES);}

W.RDMI18N={get lang(){return lang;},get flag(){return flag;},setLang:setLang,setUrl:function(u){dictUrl=u;},setDict:setDict,load:loadDict,t:tr,shown:function(el){return dIT.get.call(el||DOC.body);},leftover:function(){var PT=/[ãõçÃÕÇ]|\b(você|Você|não|Não|lance|lances|peça|peças|jogo|vitória|toque|Toque|ainda|também|então|já|são|até|dele|dela|seu|sua|seus|suas|uma|um|com|em|do|na|nas|pelo|pela|xeque|Xeque|Brancas|Pretas|Jogar|Partida)\b/;
  var tw=DOC.createTreeWalker(DOC.body,4,null),n,o=[];while((n=tw.nextNode())){var v=rd(n).trim();if(!v||!PT.test(v))continue;var p=n.parentNode;if(!p||p.closest('script,style,[data-no-tr]'))continue;if(!p.getClientRects().length)continue;o.push(v.slice(0,160));}return o;}};
})();
