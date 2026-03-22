// src/components/ExpFilterBar.jsx
import React from "react";
import useExpFilterBreakpoint from "../hooks/useExpFilterBreakpoint";
import ExpFilterBarDesktop    from "./ExpFilterBarDesktop";
import ExpFilterBarMobile     from "./ExpFilterBarMobile";

const DEBUG_CONSOLE = false;

export default function ExpFilterBar({ selectedTag, setSelectedTag }) {
  const isMobile = useExpFilterBreakpoint();

  if (DEBUG_CONSOLE) {
    console.log("[IO][ExpFilterBar] isMobile:", isMobile);
    console.log("[IO][ExpFilterBar] selectedTag:", selectedTag);
  }

  return isMobile 
    ? <ExpFilterBarMobile  selectedTag={selectedTag} setSelectedTag={setSelectedTag}/>
    : <ExpFilterBarDesktop selectedTag={selectedTag} setSelectedTag={setSelectedTag}/>;
}
