import {describeUiControl,dispatchUiFormOperation} from './UiControlPrimitives.js'

export const XIAPACK_UI_CHANNEL='xiapack-observed-ui-v1'
const selectors='button,input,textarea,select,summary,fluent-button,fluent-text-input,fluent-textarea,fluent-dropdown,fluent-checkbox,fluent-switch,fluent-radio,[role="button"],[role="tab"]'
const forbidden='input[type="password"],input[type="file"],[data-window-control],[data-viewer-window]'

export function createXiapackUiAutomationTarget({windowRef,target,identity}){
  const snapshots=new Map()
  let disposed=false,sequence=0
  const native=node=>node.shadowRoot?.querySelector('input,textarea,select')||node
  const disabled=node=>node.disabled===true||node.hasAttribute('disabled')||node.getAttribute('aria-disabled')==='true'||Boolean(node.closest('fieldset[disabled]'))
  function visible(node){
    const style=windowRef.getComputedStyle(node)
    return node.isConnected&&!node.closest('[hidden],[inert],[aria-hidden="true"]')&&!node.closest(forbidden)
      &&node.getClientRects().length>0&&style.visibility!=='hidden'&&style.visibility!=='collapse'&&style.display!=='none'
  }
  function snapshot(input){
    const document=windowRef.document,selector=input.selector||selectors
    if(typeof selector!=='string'||selector.length>512)throw Error('XIA_EXTERNAL_UI_SELECTOR_INVALID')
    const limit=Math.min(100,Math.max(1,Number(input.limit)||40)),refs=new Map(),controls=[]
    for(const node of document.querySelectorAll(selector)){
      if(!visible(node))continue
      if(controls.length===limit)break
      const ref=`sandbox-${++sequence}`;refs.set(ref,node)
      controls.push(describeUiControl(node,ref,{window:windowRef,disabled,value:node.value,native:native(node)}))
    }
    const snapshotToken=windowRef.crypto.randomUUID()
    for(const[token,value]of snapshots)if(Date.now()-value.at>120000)snapshots.delete(token)
    if(snapshots.size>=8)snapshots.delete(snapshots.keys().next().value)
    snapshots.set(snapshotToken,{refs,document,at:Date.now()})
    return {snapshotToken,controls}
  }
  function dispatch(input){
    const record=snapshots.get(input.snapshotToken),node=record?.refs.get(input.ref)
    if(!record||record.document!==windowRef.document||Date.now()-record.at>120000||!node||!visible(node))throw Error('XIA_EXTERNAL_UI_REFERENCE_STALE')
    if(disabled(node))throw Error('XIA_EXTERNAL_UI_CONTROL_DISABLED')
    if(['fill','select','check'].includes(input.operation)){
      dispatchUiFormOperation(node,input,{window:windowRef,native:native(node),disabled,
        setSelect:(node,value)=>{node.value=value;node.setAttribute('value',value)}})
    }else if(input.operation==='click'){node.focus?.();node.click()}
    else if(input.operation==='blur')native(node).blur?.()
    else if(input.operation==='hover')node.dispatchEvent(new windowRef.MouseEvent('pointerover',{bubbles:true,composed:true}))
    else throw Error('XIA_EXTERNAL_UI_OPERATION_UNSUPPORTED')
    return {dispatched:true,operation:input.operation}
  }
  async function handle(event){
    const message=event.data
    if(disposed||event.source!==target||message?.channel!==XIAPACK_UI_CHANNEL||message.type!=='request'
      ||message.instanceId!==identity.instanceId||message.generation!==identity.generation||typeof message.id!=='string')return false
    const response={channel:XIAPACK_UI_CHANNEL,type:'response',id:message.id,...identity}
    try{
      if(message.operation==='snapshot')response.result=snapshot(message.input||{})
      else if(message.operation==='dispatch')response.result=dispatch(message.input||{})
      else throw Error('XIA_EXTERNAL_UI_OPERATION_UNSUPPORTED')
      response.ok=true
    }catch(error){response.ok=false;response.error=String(error.message||error)}
    target.postMessage(response,'*')
    return true
  }
  return {handle,dispose(){disposed=true;snapshots.clear()}}
}
