export type User={id:string;phone:string;name:string;balance:number};
export type Wallet={balance:number;currency:'INR'};
export type Call={id:string;status:'connected'|'ended';listener:{id:string;name:string};elapsedSeconds:number;billedMinutes:number;endReason:string|null};
export type CallResponse={call:Call;wallet:Wallet};
