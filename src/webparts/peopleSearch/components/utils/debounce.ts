export function debounce(fn:any,delay:number){

let timer:any;

return (...args:any[])=>{

clearTimeout(timer);

timer=setTimeout(()=>fn(...args),delay);

};

}
