const API=(import.meta.env.VITE_API_URL||'/api').replace(/\/$/,'');
export async function request(path,options={}){
  const token=localStorage.getItem('expiry-token');
  let response;
  try {
    response=await fetch(`${API}${path}`,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{}) ,...options.headers}});
  } catch {
    throw new Error('Cannot reach the Expiry Alert API. Start the backend and open the app at http://localhost:5174 (do not open frontend/dist/index.html directly).');
  }
  if(response.status===204)return null;
  const contentType=response.headers.get('content-type')||'';
  if(!contentType.includes('application/json'))throw new Error('The API did not return JSON. Open Expiry Alert at http://localhost:5174 using the project dev server; another app may be using your current port.');
  const data=await response.json().catch(()=>({}));
  if(!response.ok){
    if(response.status>=500)throw new Error(data.error==='Something went wrong.'?'The server could not complete this request. Check the backend terminal and PostgreSQL setup.':data.error||'Server error. Check the backend terminal and PostgreSQL setup.');
    throw new Error(data.error||'Request failed.');
  }
  return data;
}
