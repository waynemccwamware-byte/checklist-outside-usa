function merge(a,b){const o={...a};for(const k in b){const x=o[k],y=b[k];if(!y||typeof y.t!=='number')continue;if(!x||(k==='first'?y.v<x.v:y.t>x.t))o[k]=y}return o}
