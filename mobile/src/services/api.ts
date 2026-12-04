import * as SecureStore from 'expo-secure-store';
import type {CallResponse,Wallet} from '../types';
// Android emulator: 10.0.2.2. Physical phone: replace with your computer's LAN IP.
export const API_URL=process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:4000/api';
async function request<T>(path:string,options:RequestInit={},authenticated=false):Promise<T>{
 const token=authenticated?await SecureStore.getItemAsync('pulse_token'):null;
 const response=await fetch(`${API_URL}${path}`,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`} : {}),...options.headers}});
 const data=await response.json(); if(!response.ok)throw new Error(data.error??'Request failed'); return data as T;
}
export const api={
 requestOtp:(phone:string)=>request<{message:string;devOtp?:string}>('/auth/otp/request',{method:'POST',body:JSON.stringify({phone})}),
 verifyOtp:async(phone:string,code:string)=>{const data=await request<{token:string;user:{id:string;phone:string;name:string;balance:number}}>('/auth/otp/verify',{method:'POST',body:JSON.stringify({phone,code})});await SecureStore.setItemAsync('pulse_token',data.token);return data.user;},
 wallet:()=>request<Wallet>('/wallet',{},true),
 topUp:(amount:number)=>request<Wallet>('/wallet/topups',{method:'POST',body:JSON.stringify({amount})},true),
 listeners:()=>request<{listeners:{id:string;name:string;status:string}[]}>('/listeners'),
 startCall:(listener_id:string)=>request<CallResponse>('/calls',{method:'POST',body:JSON.stringify({listener_id})},true),
 heartbeat:(id:string)=>request<CallResponse>(`/calls/${id}/heartbeat`,{method:'POST'},true),
 endCall:(id:string)=>request<CallResponse>(`/calls/${id}/end`,{method:'POST'},true),
 logout:()=>SecureStore.deleteItemAsync('pulse_token')
};
