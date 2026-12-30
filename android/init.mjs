import {attach} from './runtime.mjs';
attach();
// Bundle the snapshot, but only construct it when a producer view needs it.
// WebView deliberately disallows fetch even to the local origin.
window.gaAndroid.producerIndex=async()=>(await import('../public/producer-relations.json')).default;
document.documentElement.classList.add('handset');
