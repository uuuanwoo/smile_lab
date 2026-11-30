六元素正视图 · 代码绘制第一版

元宝、铜钱、钞票、钻石、金猪、福袋。每张 PNG 为 96×96 RGBA 透明图，使用路径、椭圆、线性与径向渐变绘制。铜钱方孔透明，福字为路径笔画。没有使用 AI 生成图片。

浏览器样张： http://localhost:4173/front-wealth-study.html
代码：dist/front-wealth-art.mjs
导出脚本：tools/render-front-wealth.mjs
缓存通过工厂函数引用索引，重复调用返回同一组图块；动画可使用 drawImage(atlas.ingot, ...) 复用。
本套为独立素材探索，当前 V11 直播页的 45 个源文件与原备份完全一致。
