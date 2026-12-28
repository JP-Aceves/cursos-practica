import re,sys
s=open(sys.argv[1]).read()
s=re.sub(r"```.*?```","",s,flags=re.S)
s="\n".join(l for l in s.split("\n") if not l.startswith("|"))
s=re.sub(r"<!--.*?-->","",s,flags=re.S)
print(len(s.split()))
