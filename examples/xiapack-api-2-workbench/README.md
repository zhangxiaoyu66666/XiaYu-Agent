# CSV workbench · CSV 工作台

This API 2.0 XIAPACK command opens from the Tools menu. It asks the host to pick one CSV, then opens the native Save dialog to copy its contents. Both text previews and session-bound blobs are handled. The program requests only the import and export permissions.

这个 API 2.0 插件从工具菜单打开。它经由宿主手选一份 CSV，再用系统另存对话框导出副本。示例同时处理短文本预览和绑定到工程会话的 Blob，只声明导入与导出权限。

Build and package it from the extracted Author Kit after running `npm ci`.

从作者工具包根目录运行以下命令。首次构建前先执行 `npm ci`。

```powershell
node .\build-xiapack.mjs .\examples\xiapack-api-2-workbench
if ($LASTEXITCODE -ne 0) { throw 'Plugin build failed.' }
& .\scripts\build\pack-component.ps1 -Source .\examples\xiapack-api-2-workbench\package -Output .\dist\csv-workbench.xiapack -Xiapack
```

Install and enable the package in XiaYu Agent. Open an HOI4 test project and choose **Tools → Copy CSV**. Choose a CSV and an output location outside the project, then compare the two files.

在夏语中安装并启用生成的包，打开 HOI4 测试工程，选择 **工具 → 复制 CSV**。选择一份 CSV，另存到工程之外，再比较两份文件。
