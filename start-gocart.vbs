Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "C:\Users\prita\internshipproject"
WshShell.Run "cmd /c npm.cmd run start > gocart-server.log 2>&1", 0, False
