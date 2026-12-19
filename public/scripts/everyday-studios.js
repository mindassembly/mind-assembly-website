(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const show = (id, text) => { const el = $(id); el.textContent = text; el.hidden = false; };
  const hide = id => { $(id).hidden = true; };
  const shuffle = xs => {
    const out = [...xs];
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i+1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  if (document.querySelector('[data-ed-memory]')) {
    const lists = [
      { words: ['Pillow','Blanket','Dream','Bedtime','Night','Yawn'], lure: 'Sleep', distractors: ['River','Window'] },
      { words: ['Cake','Honey','Candy','Jam','Sugar','Dessert'], lure: 'Sweet', distractors: ['Chair','Forest'] },
      { words: ['Coast','Waves','Sand','Shell','Tide','Beach'], lure: 'Ocean', distractors: ['Clock','Pencil'] }
    ];
    let index = 0, phase = 0;
    const reset = () => {
      phase=0; $('mem-study').replaceChildren(...lists[index].words.map(word => { const span=document.createElement('span'); span.textContent=word; return span; }));
      $('mem-study').hidden=false; hide('mem-options'); hide('mem-feedback');
      $('mem-prompt').textContent='Take a moment to read the list.'; $('mem-next').textContent="I'm ready"; $('mem-next').disabled=false;
    };
    $('mem-next').addEventListener('click', () => {
      const list = lists[index];
      if (phase===0) {
        hide('mem-study'); $('mem-options').hidden=false;
        const candidates=shuffle([...list.words,list.lure,...list.distractors]);
        $('mem-checks').replaceChildren(...candidates.map(word => { const label=document.createElement('label'); const input=document.createElement('input'); input.type='checkbox'; input.value=word; label.append(input,document.createTextNode(word)); return label; }));
        $('mem-prompt').textContent='Try recalling the original list.'; $('mem-next').textContent='Reveal the original words'; phase=1;
        $('mem-checks').querySelector('input')?.focus();
      } else if (phase===1) {
        const chosen=[...$('mem-checks').querySelectorAll('input:checked')].map(el=>el.value);
        const picked=chosen.includes(list.lure);
        show('mem-feedback', 'Original list: '+list.words.join(', ')+'. '+(picked?'You selected “'+list.lure+'”, which was related but absent.':'“'+list.lure+'” was a related word that never appeared.')+' Remembering is not always a replay of what we saw. One trial cannot measure your memory.');
        $('mem-checks').querySelectorAll('input').forEach(el=>el.disabled=true); $('mem-next').disabled=true; phase=2;
      }
    });
    $('mem-reset').addEventListener('click',()=>{index=(index+1)%lists.length;reset();});
    reset();
  }
  if (document.querySelector('[data-ed-frame]')) {
    const choices=[...document.querySelectorAll('[data-frame-answer]')];
    let phase=0, first='', positive=true;
    const copy=()=> (phase===0?positive:!positive)?'90 out of 100 parcels arrive on time.':'10 out of 100 parcels arrive late.';
    const reset=()=>{phase=0;first='';positive=Math.random()<.5;$('frame-step').textContent='Description 1 of 2';$('frame-copy').textContent=copy();$('frame-ratings').hidden=false;hide('frame-feedback');};
    choices.forEach(button=>button.addEventListener('click',()=>{
      if(phase===0){first=button.dataset.frameAnswer;phase=1;$('frame-step').textContent='Description 2 of 2';$('frame-copy').textContent=copy();}
      else if(phase===1){const second=button.dataset.frameAnswer;phase=2;hide('frame-ratings');$('frame-step').textContent='The same outcome';$('frame-copy').textContent='90 on time + 10 late = 100 parcels.';show('frame-feedback','First choice: '+first+'. Second choice: '+second+'. '+(first===second?'Your choice stayed the same.':'Your choice changed even though the facts did not.')+' Both descriptions describe identical reliability. This illustrates framing, not a judgement of your decision-making.');}
    }));
    $('frame-reset').addEventListener('click',reset);reset();
  }
  if (document.querySelector('[data-ed-rule]')) {
    const fields=['rule-a','rule-b','rule-c'].map($);
    function reset(){fields.forEach((el,i)=>el.value=4+2*i);$('rule-history').replaceChildren();hide('rule-feedback');$('rule-test').disabled=false;$('rule-reveal').disabled=false;}
    $('rule-test').addEventListener('click',()=>{
      const vals=fields.map(el=>el.valueAsNumber);
      if(fields.some(el=>!el.value||!el.checkValidity())||vals.some(v=>!Number.isInteger(v))){show('rule-feedback','Enter three whole numbers from −999 to 999.');return;}
      const fits=vals[0]<vals[1]&&vals[1]<vals[2];
      const message=vals.join(', ')+' — '+(fits?'fits the rule':'does not fit the rule')+'.';
      const li=document.createElement('li');li.textContent=message;listAppend(li);
      show('rule-feedback',message+' Can you try a sequence that would distinguish two possible rules?');
    });
    function listAppend(item){const history=$('rule-history');history.prepend(item);while(history.children.length>20)history.lastElementChild.remove();}
    $('rule-reveal').addEventListener('click',()=>{show('rule-feedback','The rule is any three strictly increasing numbers. Testing 1, 3, 9 can rule out “even numbers” and “add two”; 3, 3, 4 does not fit. A useful test distinguishes competing explanations.');$('rule-reveal').disabled=true;$('rule-test').disabled=true;});
    $('rule-reset').addEventListener('click',reset);reset();
  }
  if (document.querySelector('[data-ed-context]')) {
    const stories=[
      ['A friend sees your message but does not respond all afternoon.','Their phone battery died just after they opened the message.'],
      ['A new colleague hardly speaks during a meeting.','They are listening in a second language and need more time to follow the discussion.'],
      ['Someone arrives late to a group project meeting.','Their bus broke down and they had to find another route.']
    ];
    let index=0, phase=0, first=50;
    const slider=$('context-slider');
    const update=()=>{$('context-value').textContent=slider.value+' out of 100';};
    const reset=()=>{phase=0;$('context-position').textContent='Scenario '+(index+1)+' of '+stories.length;$('context-story').textContent=stories[index][0];$('context-question').textContent='How sure are you that this reflects their personality?';slider.value=50;slider.disabled=false;update();$('context-next').textContent='Reveal context';$('context-next').disabled=false;hide('context-feedback');};
    slider.addEventListener('input',update);
    $('context-next').addEventListener('click',()=>{
      if(phase===0){first=Number(slider.value);phase=1;$('context-story').textContent=stories[index][0]+' '+stories[index][1];$('context-question').textContent='Knowing this, how sure are you now?';$('context-next').textContent='Compare your impressions';}
      else if(phase===1){phase=2;slider.disabled=true;$('context-next').disabled=true;show('context-feedback','Before: '+first+'/100. After: '+slider.value+'/100. '+(Number(slider.value)<first?'More context reduced your certainty.':'Your certainty stayed the same or increased.')+' One behaviour can have several explanations. We can pause before drawing conclusions about someone.');}
    });
    $('context-reset').addEventListener('click',()=>{index=(index+1)%stories.length;reset();});reset();
  }
})();
