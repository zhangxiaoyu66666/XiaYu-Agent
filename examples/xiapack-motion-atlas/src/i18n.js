const en = {
  city:"New city name (optional)",
  name:"Asset ID", caption:"Display text", prompt:"Image description",generate:"Generate images",
  pick:"Choose images or video",audio:"Add music",packed:"Compose 16-bit strip",full:"Compose 32-bit strip",
  district:"District name",clear:"Clear selection",needInput:"Choose an image and enter an ID using letters, numbers or underscores.",
  staged:"Draft ready for review",error:"Could not complete the operation.",configured:"Choose an image model in settings.",
}
const zh = {
  city:"\u65b0\u57ce\u5e02\u540d\uff08\u53ef\u9009\uff09",
  name:"资源标识",caption:"显示文本",prompt:"画面描述",generate:"生成图片",
  pick:"选择图片或视频",audio:"添加音乐",packed:"合成 16 位条带",full:"合成 32 位条带",
  district:"区划名称",clear:"清空选区",needInput:"请选择图片，并填写由字母、数字或下划线组成的标识。",
  staged:"草稿已就绪，可开始审查",error:"操作未完成。",configured:"请先在设置里选择图像生成模型。",
}
export const messages = locale => locale === "zh-CN" ? zh : en
