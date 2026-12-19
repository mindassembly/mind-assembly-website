export function baseRateCounts(prevalence,sensitivity,specificity,n=1000){
  const present=Math.round(n*prevalence/100),absent=n-present;
  const tp=Math.round(present*sensitivity/100),fn=present-tp,tn=Math.round(absent*specificity/100),fp=absent-tn;
  return {tp,fn,fp,tn,positive:tp+fp,ppv:tp+fp?tp/(tp+fp):null};
}
export function nextSpan(length,misses,correct,max=10){
  if(correct) return {length:Math.min(length+1,max),misses:0,done:length===max};
  return {length,misses:misses+1,done:misses+1>=2};
}
const shuffle=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a};
function boot(root){
 const stage=root.querySelector('[data-stage]'),feedback=root.querySelector('[data-feedback]');
 const make=(tag,text='',cls='')=>{const el=document.createElement(tag);if(text!==null)el.textContent=text;if(cls)el.className=cls;return el};
 const para=t=>make('p',t);
 const button=(text,fn,primary=false)=>{const b=make('button',text,primary?'primary':'');b.type='button';b.addEventListener('click',fn);return b};
 const actions=(...items)=>{const box=make('div',null,'lab-actions');box.append(...items);return box};
 const clear=()=>{stage.replaceChildren();feedback.hidden=true;feedback.replaceChildren()};
 const heading=(step,title,body)=>{clear();stage.append(make('p',step,'lab-step'),make('h2',title));if(body)stage.append(para(body))};
 const reveal=(title,body)=>{feedback.replaceChildren(make('h3',title),para(body));feedback.hidden=false};
 const choices=(items,fn)=>{const b=make('div',null,'lab-choices');items.forEach((t,i)=>b.append(button(t,()=>fn(i,t))));stage.append(b);return b};
 const resetButton=fn=>button('Start again',fn);
 const disable=container=>container.querySelectorAll('button,input').forEach(el=>el.disabled=true);
 const digits=n=>Array.from({length:n},()=>Math.floor(Math.random()*10)).join('');
 const setInput=(type,label,min,max,value,step=1)=>{const l=make('label',label),input=make('input');input.type=type;input.min=min;input.max=max;input.step=step;input.value=value;l.append(input);return {l,input}};
 function memory(){
   const lists=[{words:['bed','pillow','night','dream','yawn','blanket','snooze','nap','tired','drowsy'],lure:'sleep',other:['window','river','paper']},{words:['cake','honey','candy','jam','sugar','dessert','cookie','syrup','chocolate','caramel'],lure:'sweet',other:['chair','forest','train']}];
   let idx=0,timer;
   function intro(){clearInterval(timer);heading('01 / Study','Read these ten words','Remember as many as you can. When you are ready, take a ten-second pause before recalling the list.');
     const list=lists[idx],box=make('div',null,'lab-words');list.words.forEach(w=>box.append(make('span',w)));stage.append(box,actions(button('I’m ready',pause,true)));}
   function pause(){heading('02 / Brief distraction','Take a short break','How many vowels are in the word “conversation”? You do not need to submit an answer.');
     const count=make('p','10 seconds remaining','lab-readout');stage.append(count);let left=10;timer=setInterval(()=>{left--;if(left<=0){clearInterval(timer);recognize();}else count.textContent=left+' seconds remaining';},1000);}
   function recognize(){heading('03 / Recognise','Which words appeared?','Select all the words you remember seeing. Then tell us how confident you feel.');
     const list=lists[idx],box=make('div',null,'lab-words');shuffle([...list.words,list.lure,...list.other]).forEach(w=>{const l=make('label'),i=make('input');i.type='checkbox';i.value=w;l.append(i,document.createTextNode(w));box.append(l)});stage.append(box);
     const {l,input}=setInput('range','Your confidence (0–100)',0,100,50,5),read=para('50 / 100');input.addEventListener('input',()=>read.textContent=input.value+' / 100');stage.append(l,read,actions(button('Reveal the original list',()=>{const selected=[...box.querySelectorAll('input:checked')].map(e=>e.value),hit=selected.includes(list.lure);disable(stage);reveal(hit?'A related word slipped in':'A related word was absent','You rated your overall confidence '+input.value+'/100. '+(hit?'You selected “'+list.lure+'”, which was not shown.':'“'+list.lure+'” was not shown.')+' The original words were: '+list.words.join(', ')+'. Related ideas can feel familiar during retrieval. This single adapted DRM trial is not a test of memory ability.');stage.append(actions(button('Try another list',()=>{idx=(idx+1)%lists.length;intro()})));},true)));}
   intro();
 }
 function bias(){
   let answers=[],anchor,positive;
   function start(){answers=[];anchor=Math.random()<.5?300:1800;positive=Math.random()<.5;framing(0)}
   function framing(i){heading('01 / Framing · '+(i+1)+' of 2','Same facts, different feeling',(i===0?positive:!positive)?'A fictional delivery service gets 90 out of 100 parcels there on time.':'A fictional delivery service gets 10 out of 100 parcels there late.');choices(['Choose this service','Not sure','Avoid this service'],(_,t)=>{answers.push(t);if(i===0)framing(1);else{heading('01 / Framing','The reliability is identical','Both descriptions report the same outcome.');reveal('Your choices: '+answers[0]+' → '+answers[1], 'Framing can shift preferences even when the facts stay the same. Your responses may or may not change; neither result identifies a personal bias.');stage.append(actions(button('Continue to anchoring',anchoring,true)))}});}
   function anchoring(){heading('02 / Anchoring','How much would it cost?','Imagine an unfamiliar desk lamp. A random comparison price is ₹'+anchor+'. What would you guess a similar lamp costs?');
     const {l,input}=setInput('number','Your estimate in rupees',0,100000,500);input.required=true;stage.append(l,actions(button('Reveal the shortcut',()=>{if(!input.checkValidity()||!input.value){input.reportValidity();return}disable(stage);reveal('Your estimate: ₹'+input.value,'The comparison number was randomly chosen, not a real market price. Numerical anchors can influence subsequent estimates. One guess cannot show whether you were influenced; comparing randomized groups would be more informative.');stage.append(actions(button('Continue to sunk cost',sunk,true)))},true)));}
   function sunk(){heading('03 / Sunk cost','A movie you no longer enjoy','You paid for a fictional film. Forty minutes in, you are bored. Leaving would let you use your time for something you prefer. The ticket cannot be refunded.');choices(['Keep watching because I paid','Leave and use my time elsewhere','Decide based on the remaining experience'],(_,t)=>{disable(stage);reveal('You chose: '+t,'Sunk costs are resources already spent and unrecoverable. Continuing just to justify them can make us overlook future alternatives. There are also valid reasons to stay, such as curiosity or company. This activity illustrates patterns, not your personality.');stage.append(actions(resetButton(start)))})}
   start();
 }
 function span(){
   let length=3,misses=0,best=0,seq='',recall='',mode='plain',firstBest=0,timer,phase='intro';
   function intro(){clearTimeout(timer);length=3;misses=0;best=0;mode='plain';heading('01 / Ungrouped','Repeat the digits','Digits appear one at a time. Repeat them in the same order. The activity starts with three digits, ends after two misses in a row at a length, or caps at ten digits.');stage.append(actions(button('Start challenge',trial,true)))}
   function trial(){clearTimeout(timer);phase='show';seq=digits(length);recall='';heading(mode==='plain'?'01 / Ungrouped':'02 / Grouped','Remember the sequence',length+' digits · '+misses+' consecutive misses at this length');const screen=make('div','Get ready','lab-number');screen.setAttribute('role','status');stage.append(screen);
     let units=mode==='plain'?[...seq]:seq.match(/.{1,3}/g),i=0;
     function show(){if(i===units.length){entry();return}const u=units[i++];screen.textContent=u;timer=setTimeout(()=>{screen.textContent='·';timer=setTimeout(show,200)},mode==='plain'?950:950*u.length)}
     timer=setTimeout(show,800);}
   function entry(){phase='recall';heading(mode==='plain'?'01 / Ungrouped':'02 / Grouped','Enter the digits in order','Use the keypad or type your answer.');const input=make('input');input.type='text';input.inputMode='numeric';input.maxLength=length;input.autocomplete='off';input.setAttribute('aria-label','Digits in order');const keys=make('div',null,'lab-keypad');for(let i=0;i<10;i++)keys.append(button(String(i),()=>{if(input.value.length<length)input.value+=String(i)}));stage.append(input,keys,actions(button('Backspace',()=>input.value=input.value.slice(0,-1)),button('Check sequence',check,true)));input.focus();input.addEventListener('input',()=>input.value=input.value.replace(/\D/g,''));input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();check()}});
     function check(){if(input.value.length!==length){reveal('Keep going','Enter all '+length+' digits before checking.');return}if(phase!=='recall')return;phase='result';const correct=input.value===seq;if(correct)best=Math.max(best,length);const result=nextSpan(length,misses,correct);disable(stage);reveal(correct?'Correct order':'Not quite','The sequence was '+seq.split('').join(' ')+'. Longest correctly repeated length this round: '+best+'.');length=result.length;misses=result.misses;stage.append(actions(button(result.done?'Finish round':'Next sequence',result.done?finish:trial,true)));}
   }
   function finish(){if(mode==='plain'){firstBest=best;heading('02 / Chunking','Try grouping instead','Your ungrouped round reached '+firstBest+' digits. In the next round, groups of up to three digits appear together. Try remembering each group as a unit, like a phone number.');mode='grouped';length=3;misses=0;best=0;stage.append(actions(button('Start grouped challenge',trial,true)));}else{heading('Reflection','Two ways to remember','Ungrouped: '+firstBest+' digits. Grouped: '+best+' digits.');reveal('What does this show?','Miller’s historical estimate was around seven chunks; Cowan found a smaller capacity around four under controlled conditions. Chunking can ease recall, but practice, timing and random sequences also affect this comparison. These are not standardized span scores.');stage.append(actions(resetButton(intro)))}}
   intro();
 }
 function attention(){
   let timer,scene=0,changed=0,running=false,startTime=0,round=0;
   const options=['A mug on the desk','A book on the shelf','A cushion on the chair'];
   function stop(){clearTimeout(timer);running=false;}
   function intro(){stop();heading('01 / Observe','Find the missing object','Two illustrations differ by one object. The slow alternating mode uses a muted blank field; choose manual mode if you prefer no motion. Pause at any time.');stage.append(actions(button('Start manual comparison',()=>play(false),true),button('Start slow alternating mode',()=>play(!matchMedia('(prefers-reduced-motion: reduce)').matches))))}
   function play(auto){stop();changed=round++%3;scene=0;startTime=performance.now();heading('02 / Compare','What changed?','Observe the picture. When you have an idea, select the changed object below.');const canvas=make('canvas',null,'lab-scene');canvas.width=960;canvas.height=540;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Illustrated reading room scene; visual task. A written alternative is below.');stage.append(canvas);
     const ctx=canvas.getContext('2d');const draw=()=>drawRoom(ctx,scene===1?changed:-1);
     const manual=button('Switch image',()=>{stop();scene=1-scene;draw();status.textContent='Image '+(scene+1)+' of 2'}),pause=button('Pause alternating',()=>{stop();draw();status.textContent='Paused. Switch images manually.'});const status=para('Image 1 of 2');
     stage.append(status,actions(manual,pause));pause.hidden=!auto;draw();
     if(auto){running=true;function cycle(){if(!running)return;ctx.fillStyle='#e7e1d5';ctx.fillRect(0,0,960,540);timer=setTimeout(()=>{if(!running)return;scene=1-scene;draw();timer=setTimeout(cycle,1250)},300)}timer=setTimeout(cycle,1250)}
     choices(options,(i)=>{stop();scene=1;draw();disable(stage);reveal(i===changed?'You spotted the change':'Here is the change',options[changed]+' disappeared. When a blank field interrupts a visual scene, local motion cues can be disrupted, making a change less obvious. This is an adapted change-blindness demonstration, not an attention score.');stage.append(actions(button('Try a different scene',()=>play(false),true),resetButton(intro)))});
     const alt=make('details');alt.append(make('summary','Written alternative (reveals the answer)'),para('The two images show a reading room. The second image is missing: '+options[changed]+'. The visual effect depends on how attention is directed, not on eyesight or intelligence.'));stage.append(alt);}
   window.addEventListener('pagehide',stop);intro();
 }
 function social(){
   function intro(){heading('01 / Conformity','Everyone else chose B','A fictional group is comparing line lengths. Which option matches the reference?');const lines=make('div',null,'lab-lines');[['Reference',160],['A',160],['B',110],['C',200]].forEach(([n,w])=>{const line=make('div',n+':');const bar=make('span');bar.style.width=w/2*.85+'%';bar.setAttribute('aria-label',w+' relative units');line.append(bar);lines.append(line)});const chat=make('div',null,'lab-chat');['Aarav: I think it’s B.','Meera: Definitely B.','Kabir: B for me too.'].forEach(t=>chat.append(para(t)));stage.append(lines,chat);
     choices(['A','B','C','I am unsure'],(_,t)=>{disable(stage);reveal('You chose '+t,'A matches the reference. People sometimes follow group judgments because they want to fit in or believe others know better. Conformity is not the same as obedience to authority. A fictional scenario cannot measure your conformity.');stage.append(actions(button('Continue to helping',help,true)))})}
   function help(){heading('02 / Bystander effect','Who will respond?','A class group chat receives a message from a student who needs assistance finding their lost notebook before a class. Several people have seen it but no one replies.');const chat=make('div',null,'lab-chat');['Student: Has anyone seen my notebook? I need it for class.','Seen by 8 people','…'].forEach(t=>chat.append(para(t)));stage.append(chat);
     choices(['Reply and offer to help','Wait for someone who knows more','Ask a specific person to check','Move on'],(_,t)=>{disable(stage);reveal('You chose: '+t,'Diffusion of responsibility can occur when several people assume someone else will respond. Pluralistic ignorance is different: people may misread each other’s silence as evidence that help is unnecessary. Context matters, and groups can also help.');stage.append(actions(resetButton(intro)))})}
   intro();
 }
 function base(){
   heading('A hypothetical screening example','1,000 simulated people','Adjust prevalence, sensitivity (how often the test finds a condition when present), and specificity (how often it is negative when absent). This is a simplified model, not advice about a real medical test.');
   const controls=make('div',null,'lab-controls');const params=[['Prevalence',1,50,1,1],['Sensitivity',50,100,95,5],['Specificity',50,100,95,5]].map(([name,min,max,val,step])=>{const {l,input}=setInput('range',name,min,max,val,step),v=make('strong',val+'%');l.insertBefore(v,input);controls.append(l);return {input,v}});stage.append(controls);
   const grid=make('div',null,'lab-population');grid.setAttribute('aria-hidden','true');const dots=Array.from({length:1000},()=>make('i'));grid.append(...dots);const legend=make('div',null,'lab-legend');const result=make('div',null,'lab-readout');result.setAttribute('role','status');stage.append(result,grid,legend);
   const update=()=>{params.forEach(x=>x.v.textContent=x.input.value+'%');const n=baseRateCounts(...params.map(x=>Number(x.input.value)));let k=0;legend.replaceChildren();[['tp','True positive',n.tp],['fn','False negative',n.fn],['fp','False positive',n.fp],['tn','True negative',n.tn]].forEach(([cls,label,count])=>{for(let end=k+count;k<end;k++)dots[k].className=cls;const row=make('div');row.append(make('i','',cls),document.createTextNode(label+': '+count));legend.append(row)});result.textContent=n.positive? n.tp+' of '+n.positive+' positive results are true positives (about '+Math.round(n.ppv*100)+'%).':'No positive results in this model.'};
   params.forEach(x=>x.input.addEventListener('input',update));update();stage.append(para('Each dot represents one simulated person. Counts are rounded to whole people. For rare conditions, even a fairly specific test can generate many false positives among people who do not have the condition. Actual test interpretation needs clinical context.'));
 }
 const handlers={'memory-rewriter':memory,'cognitive-bias-mirror':bias,'working-memory-span':span,'attention-blindness':attention,'social-influence':social,'base-rate-intuition':base};handlers[root.dataset.lab]?.();
}
function drawRoom(c,missing){
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const path=(pts,color)=>{c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
 const ellipse=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()};
 rect(0,0,960,540,'#e8dfcf');rect(0,390,960,150,'#c7ad8b');rect(0,384,960,8,'#a89275');
 for(let x=-200;x<1000;x+=110){c.strokeStyle='#ae9270';c.lineWidth=2;c.beginPath();c.moveTo(x,540);c.lineTo(x+140,390);c.stroke()}
 rect(66,47,260,217,'#9c8066');rect(76,57,240,197,'#d9d8b4');path([[76,212],[150,134],[218,206],[273,160],[316,220],[316,254],[76,254]],'#a5b79f');rect(190,57,8,197,'#9c8066');rect(76,147,240,7,'#9c8066');rect(58,259,274,10,'#b49673');
 rect(380,48,164,126,'#b08f67');rect(388,56,148,110,'#f7eee0');ellipse(462,110,35,34,'#bb7047');path([[392,164],[439,104],[486,164]],'#6e806d');path([[453,164],[509,98],[535,164]],'#9ba894');
 rect(638,66,262,235,'#9b7654');rect(650,78,238,210,'#dac0a1');[147,219,287].forEach(y=>rect(638,y,262,8,'#a77f56'));
 const book=(x,y,w,h,col)=>{rect(x,y,w,h,col);rect(x+3,y+4,w-6,3,'#e4cdb0');};
 ['#926447','#6a7760','#bf9670','#82574a','#777e87'].forEach((col,i)=>book(662+i*23,94,18,53,col));if(missing!==1)book(790,95,23,52,'#ab4d37');book(823,103,24,44,'#6b7969');book(852,99,18,48,'#9f8059');
 ['#71816f','#aa694f','#d8b77d','#767b89','#846753','#a15942'].forEach((col,i)=>book(666+i*35,172,27,47,col));rect(676,256,95,22,'#e7d4b6');rect(686,245,95,11,'#8e6350');ellipse(852,262,20,18,'#56806c');
 ellipse(505,496,342,26,'#b29979');rect(120,354,16,137,'#805e44');rect(483,354,16,137,'#805e44');rect(102,336,421,24,'#98714f');rect(100,333,425,9,'#ab855e');rect(136,360,151,34,'#a8825b');rect(201,372,21,5,'#6a523c');
 rect(164,292,82,37,'#d1af75');rect(171,285,82,10,'#637965');rect(275,322,91,8,'#b7a58a');path([[275,322],[291,291],[335,289],[366,322]],'#eee5d3');c.strokeStyle='#9a8260';c.beginPath();c.moveTo(319,293);c.lineTo(320,320);c.stroke();
 rect(446,284,8,48,'#5d7167');ellipse(450,331,27,4,'#5d7167');path([[420,278],[433,249],[471,249],[485,278]],'#788b70');
 if(missing!==0){rect(382,307,22,24,'#9a5036');ellipse(393,307,11,4,'#663b2b');c.strokeStyle='#9a5036';c.lineWidth=5;c.beginPath();c.arc(405,317,8,-Math.PI/2,Math.PI/2);c.stroke()}
 rect(695,390,15,95,'#7b5b43');rect(826,390,15,95,'#7b5b43');rect(672,319,194,100,'#8f947b');ellipse(769,361,102,61,'#8f947b');rect(681,384,175,39,'#a7ae90');rect(659,367,30,66,'#73836d');rect(846,367,30,66,'#73836d');
 if(missing!==2){rect(747,341,62,45,'#b96749');path([[747,341],[809,341],[801,386],[754,386]],'#b96749')}
 rect(88,363,13,27,'#774f35');ellipse(94,358,19,13,'#68836a');ellipse(79,346,13,22,'#66836a');ellipse(108,342,14,23,'#7c9473');
}
if(typeof document!=='undefined')document.querySelectorAll('[data-lab]').forEach(boot);
