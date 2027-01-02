import {cudaTools,cudaSearch} from './cuda-data.mjs';
import {localExperimentTools,localExperiment} from './experiment.mjs';
import {atlasFetch} from './transport.mjs';
export {atlasFetch};
export const tools=[...cudaTools,...localExperimentTools];
export async function search(name,args={}){
 if(localExperimentTools.some(t=>t.name===name))return localExperiment(name,args);
 return cudaSearch(name,args);
}
