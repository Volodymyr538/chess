var G=new Chess();
var me='w',sel=null,legal=[],sugg=[],sIdx=0,winPct=50,evCp=0,depthDone=0;
var eng=null,ready=false,running=false,queued=false,curFen='',pv={};
var GL={p:'♟︎',n:'♞︎',b:'♝︎',r:'♜︎',q:'♛︎',k:'♚︎'};
var NM={p:'ПЕШКА',n:'КОНЬ',b:'СЛОН',r:'ЛАДЬЯ',q:'ФЕРЗЬ',k:'КОРОЛЬ'};
var $=function(i){return document.getElementById(i)};

function pct(sc){
if(sc>=20000)return 100;
if(sc<=-20000)return 0;
var c=Math.max(-3000,Math.min(3000,sc));
return Math.max(1,Math.min(99,Math.round(100/(1+Math.pow(10,-c/400)))))}

function initEngine(){
try{eng=new Worker('engine/stockfish-19-lite-single.js')}
catch(e){$('eng').textContent='ОШИБКА ДВИЖКА';return}
eng.onerror=function(){$('eng').textContent='ОШИБКА ДВИЖКА'};
eng.onmessage=function(e){onLine(typeof e.data==='string'?e.data:'')};
eng.postMessage('uci')}

function onLine(l){
if(l==='uciok'){eng.postMessage('setoption name MultiPV value 3');eng.postMessage('isready');return}
if(l.indexOf('readyok')>=0){ready=true;$('eng').textContent='ENGINE ONLINE';if(!$('play').classList.contains('hidden'))request();return}
if(l.indexOf('bestmove')===0){
running=false;
if(queued){queued=false;launch()}
else{$('eng').textContent='ENGINE ONLINE · D'+depthDone;show()}
return}
if(l.indexOf('info')===0&&running&&!queued&&curFen===G.fen())parseInfo(l)}

function parseInfo(l){
if(/bound/.test(l))return;
var m=/ depth (\d+).* multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/.exec(l);
if(!m)return;
var d=+m[1],k=+m[2],n=+m[4];
var sc=m[3]==='cp'?n:(n>0?30000-n:-30000-n);
if(!pv[k]||d>=pv[k].d)pv[k]={d:d,sc:sc,uci:m[5]};
if(k===1&&pv[1]){depthDone=d;rebuild()}}

function rebuild(){
var side=G.turn();
evCp=side===me?pv[1].sc:-pv[1].sc;
winPct=pct(evCp);
if(side===me){
var ms=G.moves({verbose:true});
var out=[];
for(var k=1;k<=3;k++){
if(!pv[k])continue;
var u=pv[k].uci;
for(var i=0;i<ms.length;i++){
if(ms[i].from+ms[i].to+(ms[i].promotion||'')===u){out.push({m:ms[i],sc:pv[k].sc});break}}}
sugg=out;
if(sIdx>=sugg.length)sIdx=0}
$('eng').textContent='СЧИТАЮ · D'+depthDone;
show()}

function launch(){
curFen=G.fen();pv={};depthDone=0;running=true;
eng.postMessage('position fen '+curFen);
eng.postMessage('go movetime '+(G.turn()===me?2500:1200))}

function request(){
if(!ready||G.game_over())return;
if(running){queued=true;eng.postMessage('stop');return}
launch()}

function stopEngine(){
if(running){queued=false;eng.postMessage('stop')}}

function sqName(r,c){return 'abcdefgh'[c]+(8-r)}

function moveText(m){
if(m.flags.indexOf('k')>=0)return 'РОКИРОВКА O-O';
if(m.flags.indexOf('q')>=0)return 'РОКИРОВКА O-O-O';
return NM[m.piece]+' '+m.from+(m.captured?' × ':' → ')+m.to}

function evText(){
if(Math.abs(evCp)>=20000)return evCp>0?'M+':'M−';
var v=evCp/100;return (v>0?'+':'')+v.toFixed(1)}

function show(){
var bd=$('board');bd.innerHTML='';
var b=G.board(),flip=me==='b';
var hist=G.history({verbose:true});
var last=hist[hist.length-1];
var sg=(G.turn()===me&&!G.game_over())?sugg[sIdx]:null;
for(var i=0;i<8;i++)for(var j=0;j<8;j++){
var r=flip?7-i:i,c=flip?7-j:j;
var name=sqName(r,c);
var cls='sq '+((r+c)%2===0?'l':'d');
if(last&&(last.from===name||last.to===name))cls+=' last';
if(sel===name)cls+=' sel';
if(sg&&(sg.m.from===name||sg.m.to===name))cls+=' hint';
var lm=null;
for(var k=0;k<legal.length;k++)if(legal[k].to===name)lm=legal[k];
if(lm)cls+=lm.captured?' cap':' dot';
var d=document.createElement('div');
d.className=cls;d.dataset.sq=name;
var p=b[r][c];
if(p){var s=document.createElement('span');s.className='p '+(p.color==='w'?'pw':'pb');s.textContent=GL[p.type];d.appendChild(s)}
if(j===7){var cr=document.createElement('span');cr.className='co r';cr.textContent=8-r;d.appendChild(cr)}
if(i===7){var cf=document.createElement('span');cf.className='co f';cf.textContent='abcdefgh'[c];d.appendChild(cf)}
bd.appendChild(d)}
var ln=$('ln');
if(sg){
var A='abcdefgh';
var fc=flip?7-A.indexOf(sg.m.from[0]):A.indexOf(sg.m.from[0]);
var fr=flip?parseInt(sg.m.from[1])-1:8-parseInt(sg.m.from[1]);
var tc=flip?7-A.indexOf(sg.m.to[0]):A.indexOf(sg.m.to[0]);
var tr=flip?parseInt(sg.m.to[1])-1:8-parseInt(sg.m.to[1]);
var x1=fc+.5,y1=fr+.5,x2=tc+.5,y2=tr+.5;
var dx=x2-x1,dy=y2-y1,L=Math.sqrt(dx*dx+dy*dy)||1;
ln.setAttribute('x1',x1+dx/L*.15);ln.setAttribute('y1',y1+dy/L*.15);
ln.setAttribute('x2',x2-dx/L*.55);ln.setAttribute('y2',y2-dy/L*.55);
ln.setAttribute('opacity','.9')}
else ln.setAttribute('opacity','0');
$('evFill').style.height=winPct+'%';
$('evNum').textContent=evText();
var h=G.history(),out='';
for(var n=0;n<h.length;n++){if(n%2===0)out+=(n/2+1)+'. ';out+=h[n]+' '}
$('hist').textContent=out;
var sb=$('sugs');sb.innerHTML='';
if(G.turn()===me&&sugg.length&&!G.game_over()){
sugg.forEach(function(s,i){
var e=document.createElement('div');
e.className='sug'+(i===sIdx?' on':'');
e.innerHTML='<span>'+moveText(s.m)+'</span><span>'+pct(s.sc)+'%</span>';
e.onclick=function(){sIdx=i;show()};
sb.appendChild(e)})}
var nx=$('next'),np=$('nextPct'),om=$('opMove');
if(G.game_over()){
nx.textContent=G.in_checkmate()?(G.turn()===me?'МАТ. ВЫ ПРОИГРАЛИ':'МАТ. ВЫ ВЫИГРАЛИ'):'НИЧЬЯ';np.textContent=''}
else if(G.turn()===me){
if(sugg.length){nx.textContent=moveText(sugg[sIdx].m);np.textContent=pct(sugg[sIdx].sc)+'%'}
else{nx.textContent='СЧИТАЮ…';np.textContent=''}}
else{nx.textContent='ЖДУ ХОД ПРОТИВНИКА';np.textContent=''}
if(last&&last.color!==me){
var idx=h.length-1;
om.textContent=(Math.floor(idx/2)+1)+(last.color==='w'?'. ':'... ')+last.san}
else if(!last)om.textContent='—';
else om.textContent=G.turn()===me?'—':'ВВЕДИТЕ ХОД НА ДОСКЕ'}

function update(){
sel=null;legal=[];sugg=[];sIdx=0;pv={};
if(G.game_over()){
stopEngine();
winPct=G.in_checkmate()?(G.turn()===me?0:100):50;
evCp=winPct===100?30000:winPct===0?-30000:0;
$('eng').textContent=ready?'ENGINE ONLINE':'ЗАГРУЗКА ДВИЖКА…';
show();return}
$('eng').textContent=ready?'СЧИТАЮ…':'ЗАГРУЗКА ДВИЖКА…';
show();
request()}

function onTap(name){
if(G.game_over())return;
var mv=null;
for(var i=0;i<legal.length;i++)if(legal[i].to===name)mv=legal[i];
if(mv){G.move({from:mv.from,to:mv.to,promotion:'q'});update();return}
var p=G.get(name);
if(p&&p.color===G.turn()){sel=name;legal=G.moves({square:name,verbose:true})}
else{sel=null;legal=[]}
show()}

$('board').addEventListener('click',function(e){
var t=e.target;
while(t&&!t.dataset.sq)t=t.parentNode;
if(t)onTap(t.dataset.sq)});

function start(color){
me=color;G=new Chess();winPct=50;evCp=0;depthDone=0;
$('setup').classList.add('hidden');
$('play').classList.remove('hidden');
update()}

$('meFirst').onclick=function(){start('w')};
$('opFirst').onclick=function(){start('b')};
$('restart').onclick=function(){
stopEngine();
$('play').classList.add('hidden');
$('setup').classList.remove('hidden')};
$('undo').onclick=function(){
if(!G.history().length)return;
G.undo();
update()};

initEngine();
