import {services as core} from './src/services-core.mjs';
import {readPublic} from './reader.mjs';
export {chunks,translate} from './src/services-core.mjs';
export const services=(fetcher=fetch,openPage=readPublic)=>core(fetcher,openPage);
