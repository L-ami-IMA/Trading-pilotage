using System; using System.IO; using System.Linq; using System.Reflection; using System.Collections.Generic;
var dll = Directory.GetFiles(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile)+"/.nuget/packages","cAlgo.API.dll",SearchOption.AllDirectories).First();
var paths = new List<string>(Directory.GetFiles(System.Runtime.InteropServices.RuntimeEnvironment.GetRuntimeDirectory(),"*.dll")); paths.Add(dll); paths.AddRange(Directory.GetFiles(Path.GetDirectoryName(dll),"*.dll").Where(x=>x!=dll));
using var ctx = new MetadataLoadContext(new PathAssemblyResolver(paths));
var a = ctx.LoadFromAssemblyPath(dll);
string N(Type t)=> t.IsGenericType ? t.Name.Split('`')[0]+"<"+string.Join(",",t.GetGenericArguments().Select(N))+">" : t.Name;
void Out(string title,IEnumerable<string> L){ Console.WriteLine("::notice title="+title+"::"+string.Join("%0A",L)); }
string M(MethodInfo m)=> N(m.ReturnType)+" "+m.Name+"("+string.Join(", ",m.GetParameters().Select(p=>N(p.ParameterType)+" "+p.Name+(p.IsOptional?"=":"")))+")";
var all=BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance;
var algo=a.GetType("cAlgo.API.Robot"); var ms=new List<MethodInfo>(); for(var t=algo;t!=null&&t.Assembly==a;t=t.BaseType) ms.AddRange(t.GetMethods(all|BindingFlags.DeclaredOnly));
bool dep(MethodInfo m)=> m.GetCustomAttributesData().Any(x=>x.AttributeType.Name=="ObsoleteAttribute");
foreach(var n in new[]{"ModifyPendingOrder","PlaceStopLimitOrder","ExecuteMarketOrder","ModifyPosition"}) Out(n, ms.Where(m=>m.Name==n&&!dep(m)).Select(M).Distinct());
var po=a.GetType("cAlgo.API.PendingOrder"); Out("PendingOrder", po.GetProperties().Select(p=>N(p.PropertyType)+" "+p.Name).Concat(po.GetMethods().Where(m=>!m.IsSpecialName).Select(M)));
var sy=a.GetType("cAlgo.API.Internals.Symbol"); Out("Symbol", sy.GetProperties().Select(p=>N(p.PropertyType)+" "+p.Name).Concat(sy.GetMethods().Where(m=>m.Name.Contains("Volume")).Select(M)));
Out("PendingOrderType", a.GetType("cAlgo.API.PendingOrderType").GetFields().Select(f=>f.Name));
