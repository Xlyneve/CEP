// Keep off-screen result images from competing with the first visible cards.
let observer;
export function deferSearchCardImages(root) {
  root.querySelectorAll('img').forEach(image=>{
    if(image.dataset.cepDeferredImage){observer?.observe(image);return;}
    const src=image.getAttribute('src');
    if(!src||src.startsWith('data:')||src.startsWith('blob:'))return;
    image.loading='lazy';image.decoding='async';
    if(!('IntersectionObserver' in window))return;
    image.dataset.cepDeferredImage=src;
    image.removeAttribute('src');
    const srcset=image.getAttribute('srcset');
    if(srcset){image.dataset.cepDeferredSrcset=srcset;image.removeAttribute('srcset');}
    observer ||= new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        const target=entry.target;
        if(target.dataset.cepDeferredSrcset){target.srcset=target.dataset.cepDeferredSrcset;delete target.dataset.cepDeferredSrcset;}
        target.src=target.dataset.cepDeferredImage;
        delete target.dataset.cepDeferredImage;
        observer.unobserve(target);
      }
    },{rootMargin:'80px 0px'});
    observer.observe(image);
  });
}
window.deferCepSearchImages=deferSearchCardImages;

window.releaseDeferredSearchImages=root=>{
  root.querySelectorAll('img[data-cep-deferred-image]').forEach(image=>observer?.unobserve(image));
};
