import {createContext} from "react";

// Provided by the AST editor: opens the add menu for an empty slot. Absent in the read-only viewer.
export const AddChildContext = createContext<((nodeId: string, slot: string, clientX: number, clientY: number) => void) | undefined>(undefined);
