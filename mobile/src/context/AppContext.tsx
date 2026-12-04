import React,{createContext,useContext,useState} from 'react';
import type {User} from '../types';
type Ctx={user:User|null;setUser:(u:User|null)=>void};
const Context=createContext<Ctx>({user:null,setUser:()=>{}});
export function AppProvider({children}:{children:React.ReactNode}){const [user,setUser]=useState<User|null>(null);return <Context.Provider value={{user,setUser}}>{children}</Context.Provider>}
export const useApp=()=>useContext(Context);
