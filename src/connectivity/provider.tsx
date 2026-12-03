import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNetworkState } from 'expo-network';
const Context = createContext({ offline: false, reconnect: 0 });
/** One device subscription; reconnecting invalidates reads without replaying any mutation. */
export function ConnectivityProvider({ children }: { children: ReactNode }) {
 const network = useNetworkState(), offline = network.isConnected === false || network.isInternetReachable === false;
 const previous = useRef(offline), [reconnect, setReconnect] = useState(0);
 useEffect(() => { if (previous.current && !offline) setReconnect(value => value + 1); previous.current = offline; }, [offline]);
 return <Context.Provider value={{ offline, reconnect }}>{children}</Context.Provider>;
}
export function useConnectivity() { return useContext(Context); }
