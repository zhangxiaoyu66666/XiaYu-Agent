export { escapeHtml } from './HtmlEscape.js'
export {
  renderProgressRing,
  createProgressRingElement,
  syncProgressRing,
  renderProgressLabel,
  syncProgressLabel,
} from './ProgressRing.js'

// DOM-only primitives shared by the host inspector and sandbox SDK. No Tauri,
// document history, file access or application state is available here.
export function uiControlGeometry(node, window) {
  const rect=node.getBoundingClientRect?.()
  if(!rect)return {}
  const number=value=>Number.isFinite(value)?Math.max(-10000000,Math.min(10000000,value)):0
  const style=window.getComputedStyle?.(node)
  const presentation=Object.fromEntries(['color','fontFamily','fontSize','lineHeight','letterSpacing']
    .filter(key=>typeof style?.[key]==='string').map(key=>[key,style[key].slice(0,256)]))
  const geometry=Object.fromEntries(['x','y','left','top','right','bottom','width','height'].map(key=>[key,number(rect[key])]))
  Object.assign(geometry,{scrollLeft:number(node.scrollLeft),scrollTop:number(node.scrollTop),transform:String(style?.transform??'none').slice(0,256)})
  return {geometry,...(Object.keys(presentation).length?{presentation}:{}),
    ...(node.tagName==='IMG'?{image:{width:number(node.naturalWidth),height:number(node.naturalHeight),complete:node.complete===true}}:{})}
}

export function describeUiControl(node,ref,{window,disabled,value,native=node,labelFallback=node.textContent}={}){
  const attributes=Object.fromEntries([...(node.attributes??[])]
    .filter(attr=>(/^(data-|aria-)/.test(attr.name)&&!/bound$/.test(attr.name))||['name','type','role','title','min','max','step','pattern','readonly','required','minlength','maxlength','multiple','accept','contenteditable'].includes(attr.name))
    .sort((left,right)=>Number(/^(data-|aria-)/.test(left.name))-Number(/^(data-|aria-)/.test(right.name)))
    .slice(0,24).map(attr=>[attr.name,String(attr.value).slice(0,160)]))
  const label=String(node.getAttribute?.('aria-label')||node.getAttribute?.('title')||labelFallback||'').replace(/\s+/g,' ').trim().slice(0,160)
  const options=node.matches?.('fluent-dropdown, select')?[...node.querySelectorAll('fluent-option, option')]:null
  const validity=native?.validity??node.elementInternals?.validity
  const validationMessage=native?.validationMessage??node.elementInternals?.validationMessage
  return {ref,tag:node.tagName.toLowerCase(),label,attributes,disabled:disabled(node),...uiControlGeometry(node,window),
    ...(value!==undefined?{value:String(value).slice(0,256),valueTruncated:String(value).length>256}:{}),
    ...(options?{options:options.slice(0,80).map(option=>({value:String(option.value??option.getAttribute('value')??''),label:String(option.textContent??'').trim().slice(0,160),disabled:disabled(option),selected:option.selected===true})),optionsTruncated:options.length>80}:{}),
    ...(validity?{validity:Object.fromEntries(['valid','valueMissing','typeMismatch','patternMismatch','rangeUnderflow','rangeOverflow','stepMismatch','badInput','tooLong','tooShort','customError'].map(key=>[key,Boolean(validity[key])])),validationMessage:String(validationMessage??'').slice(0,200)}:{}),
    ...(typeof node.checked==='boolean'?{checked:node.checked}:{})}
}

export function dispatchUiFormOperation(node,input,{window,native=node,writeValue=(node,value)=>{node.value=value},setSelect=(node,value)=>{node.value=value},disabled=()=>false}={}){
  const event=(target,type,Constructor=window.Event,init={})=>target.dispatchEvent(new Constructor(type,{bubbles:true,composed:true,cancelable:true,...init}))
  const unsupported=()=>{throw Error('XIA_EXTERNAL_UI_OPERATION_UNSUPPORTED')}
  if(input.operation==='fill'){
    if(!node.matches?.('fluent-text-input, fluent-textarea, input, textarea')||['checkbox','radio','button','submit','reset','password','file'].includes(node.getAttribute?.('type')))unsupported()
    if(typeof input.value!=='string'||input.value.length>20000)throw Error('XIA_EXTERNAL_UI_VALUE_INVALID')
    if(node.readOnly||node.hasAttribute?.('readonly'))throw Error('XIA_EXTERNAL_UI_CONTROL_READONLY')
    native.focus?.();writeValue(node,input.value)
    event(native,'input',window.InputEvent||window.Event,{inputType:'insertReplacementText',data:null});event(native,'change')
  }else if(input.operation==='select'){
    if(!node.matches?.('fluent-dropdown, select')||typeof input.value!=='string')unsupported()
    const option=[...node.querySelectorAll('fluent-option, option')].find(option=>String(option.value??option.getAttribute('value'))===input.value)
    if(!option||disabled(option))throw Error('XIA_EXTERNAL_UI_OPTION_UNAVAILABLE')
    setSelect(node,input.value);event(node,'input');event(node,'change')
  }else if(input.operation==='check'){
    if(!node.matches?.('fluent-checkbox, fluent-switch, fluent-radio, input[type="checkbox"], input[type="radio"]')||typeof input.checked!=='boolean')unsupported()
    node.checked=input.checked;event(node,'input');event(node,'change')
  }else unsupported()
}
