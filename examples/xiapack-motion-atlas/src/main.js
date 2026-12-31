import {createXiapackRpcClient,packMapColors} from "@xiadev/extension-sdk"
import {installXiapackFluentTheme,readFluentTextControlValue,writeFluentTextControlValue} from "@xiadev/extension-sdk/fluent"
import {messages} from "./i18n.js"

const client = createXiapackRpcClient({idPrefix:"atlas"})
const releaseTheme = installXiapackFluentTheme()
const lifetime = new AbortController()
const {signal} = lifetime
const element = id => document.getElementById(id)
const value = id => readFluentTextControlValue(element(id)).trim()
const report = text => { element("result").textContent = text }
let copy = messages(navigator.language)
window.addEventListener("pagehide",()=>{ lifetime.abort(); releaseTheme(); client.dispose() },{once:true})

function action(id,run) {
  element(id).addEventListener("click",async () => {
    const buttons = [...document.querySelectorAll("fluent-button")]
    buttons.forEach(button=>{button.disabled=true})
    try { await run() }
    catch { if (!signal.aborted) report(copy.error) }
    finally { if (!signal.aborted) buttons.forEach(button=>{button.disabled=false}) }
  },{signal})
}

function mountDistrict() {
  element("district").hidden = false
  const members = new Set()
  let revision, pending, running = false
  async function publish() {
    if (running) return
    running = true
    try {
      while (pending && !signal.aborted) {
        const request = pending
        pending = undefined
        await client.hoi4.map.publishColors(request)
      }
    } catch { if (!signal.aborted) report(copy.error) }
    finally { running = false }
  }
  function update() {
    const label = value("label") || copy.district
    const groups = members.size ? [{id:"area",label,color:"#488edb",provinceIds:[...members]}] : []
    const provinces = [...members].map(id=>({id,color:"#488edb"}))
    pending = {revision,groups,packedProvinces:packMapColors(provinces),sequence:0,complete:true,updateId:crypto.randomUUID(),signal}
    report(String(members.size))
    void publish()
  }
  client.hoi4.map.onModeChanged(context=>{
    if (revision !== context.revision) { members.clear(); revision=context.revision }
    update()
  })
  client.hoi4.map.onEdit(edit=>{
    if (revision && edit.revision !== revision) return
    revision = edit.revision
    for (const id of edit.provinceIds) {
      if (edit.modifierKeys.altKey) members.delete(id)
      else members.add(id)
    }
    update()
  })
  element("label").addEventListener("change",()=>{if (revision) update()},{signal})
  action("clear",()=>{ members.clear(); if (revision) update() })
}

async function mountArtwork(context) {
  let files = [], audio, selection = context
  const pendingRelease = new Set()
  let releasing = 0
  async function drainReleases() {
    releasing++
    try {
      while (pendingRelease.size && !signal.aborted) {
        const handle = pendingRelease.values().next().value
        pendingRelease.delete(handle)
        try {
          const released = await client.media.releaseBlob(handle)
          if (!released && !signal.aborted) console.debug('atlas.release', { released })
        } catch (error) {
          if (!signal.aborted) console.warn('atlas.release', { code: error?.code || error?.name })
        }
      }
    } finally { releasing-- }
  }
  function release(media, retained = []) {
    const keep = new Set(retained.map(item => item.blobHandle))
    for (const item of media) if (item?.blobHandle && !keep.has(item.blobHandle)) pendingRelease.add(item.blobHandle)
    while (pendingRelease.size && releasing < 3 && !signal.aborted) void drainReleases()
  }
  // The host retires all remaining handles with this frame.
  signal.addEventListener('abort', () => pendingRelease.clear(), { once: true })
  const panel = client.role === "builtin"
  const setInput = items => {
    if (!items?.length) return
    release(files, items)
    files = items
    report(files.map(file=>file.name).join(", "))
  }
  function location(next) {
    selection = next
    element("art").hidden = !next
    release([...files, audio])
    files = []
    audio = undefined
    writeFluentTextControlValue(element("name"),next ? "province_" + next.objectId : "")
    element("location").hidden = !next?.facts?.victoryPointKey
    writeFluentTextControlValue(element("city"),"")
    writeFluentTextControlValue(element("caption"),"")
    report(next?.facts?.victoryPointKey || "")
  }
  if (panel) {
    location(context)
    client.on("builtin.contextChanged",location)
  } else element("art").hidden = false
  const receive = async () => {
    const owner = selection
    try {
      const images = await client.media.takeHandoff()
      if (owner && owner === selection) setInput(images)
      else if (images) release(images)
    } catch { if (!signal.aborted && owner === selection) report(copy.error) }
  }
  client.media.onHandoff(receive)
  await receive()
  const pick = (name,extensions,multiple) => client.host.pickLocalFile({filters:[{name,extensions}],multiple,signal})
  action("pick", async()=>{
    const owner=selection
    const input=await pick(copy.pick,["png","jpeg","jpg","gif","webp","apng","mp4","webm"],true)
    if (selection===owner) setInput(input)
    else if (input) release(input)
  })
  action("audio", async()=>{
    const owner=selection
    const file = await pick(copy.audio,["wav","ogg","mp3","flac","m4a","mp4","webm"],false)
    if (!file) return
    try {
      if (owner !== selection) return
      const result = await client.media.transcodeAudio({ source: { kind:"blob", blobHandle:file.blobHandle },
        format:"ogg", sampleRate:44100, channels:2, signal })
      if (!result) return
      if (owner !== selection) return release([result])
      release([audio], [result])
      audio = result
      report(file.name)
    } finally {
      release([file], audio ? [audio] : [])
    }
  })
  action("generate",async()=>{
    const owner=selection
    const result=await client.ai.generateImage({prompt:value("prompt"),n:2,aspect:"3:4",signal})
    if (owner !== selection) return release(result?.images ?? [])
    if (result?.status==="notConfigured") report(copy.configured)
    if (result?.status==="approved") setInput(result.images)
  })
  async function compose(templateId) {
    const id=value("name"), caption=value("caption"), owner=selection
    const city=panel && owner?.facts?.victoryPointKey && value("city")
    if (!/^[A-Za-z0-9_]{1,64}$/.test(id) || !files.length) return report(copy.needInput)
    const result=await client.media.editImage({mode:"template",templateId,selectedFiles:files,signal})
    if (!result) return
    if (selection !== owner) return release(result.outputs)
    const [strip]=result.outputs
    const texture="gfx/interface/motion_atlas/" + id + ".dds"
    const changes=[
      {kind:"binary",file:texture,blobHandle:strip.blobHandle},
      {kind:"gfx",file:"interface/motion_atlas.gfx",registrations:[{
        kind:"frameAnimatedSpriteType",name:"GFX_motion_"+id,texture,noOfFrames:strip.noOfFrames,
        animationRateFps:strip.animation.fps,looping:true,playOnShow:true,onExisting:"replace",
      }]},
    ]
    if (audio) changes.push({kind:"binary",file:"music/motion_atlas_"+id+".ogg",blobHandle:audio.blobHandle})
    const entries=[]
    if (caption) {
      const key="motion_atlas_"+id
      changes.push({file:"common/scripted_localisation/"+key+".txt",
        content:"defined_text = { name = "+key+" text = { localization_key = "+key+"_desc } }\n"},
      )
      entries.push({key:key+"_desc",value:caption})
    }
    if (city) entries.push({key:owner.facts.victoryPointKey,value:city})
    if (entries.length) changes.push({kind:"localisation",entries})
    try {
      const receipt = await client.draft.stageBatch({ files: changes, signal })
      if (receipt?.staged && selection === owner) report(copy.staged)
    } finally {
      release(result.outputs, [...files, ...(audio ? [audio] : [])])
    }
  }
  action("packed",()=>compose("r5g6b5"))
  action("full",()=>compose("bgra8"))
}

async function start() {
  const context = await client.editor.context()
  signal.throwIfAborted()
  copy = messages(context.language)
  for (const node of document.querySelectorAll("[data-copy]")) node.textContent=copy[node.dataset.copy]
  if (context.mapModeId) mountDistrict()
  else await mountArtwork(context)
}
start().catch(()=>{if(!signal.aborted) report(copy.error)})
