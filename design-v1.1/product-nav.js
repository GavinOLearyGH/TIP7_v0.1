/* Accessible, product-independent disclosure. No shared data or external calls. */
(() => {
  const trigger=document.getElementById('tip-products-toggle');
  const panel=document.getElementById('tip-product-navigation');
  const close=document.getElementById('tip-products-close');
  if(!trigger||!panel||!close)return;
  const isOpen=()=>trigger.getAttribute('aria-expanded')==='true';
  const setOpen=(open,restoreFocus=false)=>{
    trigger.setAttribute('aria-expanded',String(open));
    panel.hidden=!open;
    if(restoreFocus)trigger.focus();
  };
  trigger.addEventListener('click',()=>setOpen(!isOpen()));
  close.addEventListener('click',()=>setOpen(false,true));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&isOpen()){event.preventDefault();setOpen(false,true);}
  });
  panel.addEventListener('click',event=>{
    const link=event.target.closest?.('a[data-tip-external]');
    if(!link)return;
    setOpen(false);
  });
  window.addEventListener('hashchange',()=>setOpen(false));
})();
