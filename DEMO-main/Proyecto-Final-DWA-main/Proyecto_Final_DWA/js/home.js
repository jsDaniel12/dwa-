// Toggle menú móvil accesible
const hamb = document.getElementById('hamb');
const menu = document.getElementById('menu');
if (hamb && menu){
  const mq = window.matchMedia('(max-width:960px)');
  const apply = ()=>{
    if(mq.matches){
      menu.style.display = menu.classList.contains('open') ? 'flex' : 'none';
      menu.style.flexDirection = 'column';
      menu.style.position='absolute';
      menu.style.top='60px';
      menu.style.right='20px';
      menu.style.background='#fff';
      menu.style.padding='10px';
      menu.style.border='1px solid #00000022';
      menu.style.borderRadius='12px';
    }else{
      menu.style.display='flex';
      menu.style.position='static';
      menu.style.flexDirection='row';
      menu.classList.remove('open');
    }
  };
  apply();
  window.addEventListener('resize', apply);
  hamb.addEventListener('click', ()=>{
    menu.classList.toggle('open');
    apply();
  });
}

// Demo: manejo del form de reservas
const form = document.getElementById('form-reserva');
if(form){
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    alert('¡Reserva enviada! (demo)');
    form.reset();
  });
}
