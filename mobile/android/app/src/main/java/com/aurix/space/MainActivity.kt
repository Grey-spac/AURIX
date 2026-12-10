package com.aurix.space
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlinx.coroutines.launch

internal const val SITE = "https://aurix-space.vercel.app"
private val BRAND_LOGO = R.drawable.aurix_brand_logo
private val Ink = Color(0xFF090A0D)
private val Panel = Color(0xFF171922)
internal val Gold = Color(0xFFD5A64F)
private val Cream = Color(0xFFF4F0E7)
internal val Muted = Color(0xFFA4A5AE)

class MainActivity : ComponentActivity() {
 override fun onCreate(savedInstanceState: Bundle?) { super.onCreate(savedInstanceState); enableEdgeToEdge(); setContent { val context = LocalContext.current; var darkTheme by remember { mutableStateOf(getSharedPreferences("aurix_preferences", MODE_PRIVATE).getBoolean("dark_theme", true)) }; AurixTheme(darkTheme) { AurixApp(darkTheme, onThemeChange = { darkTheme = it; getSharedPreferences("aurix_preferences", MODE_PRIVATE).edit().putBoolean("dark_theme", it).apply() }) } } }
}
@Composable private fun AurixTheme(dark: Boolean, content: @Composable () -> Unit) {
 MaterialTheme(colorScheme = if (dark) darkColorScheme(primary=Gold, background=Ink, surface=Panel, onBackground=Cream, onSurface=Cream) else lightColorScheme(primary=Color(0xFF9A6B20), background=Color(0xFFF7F5F0), surface=Color.White, onBackground=Color(0xFF24211B), onSurface=Color(0xFF24211B)), content=content)
}
private data class Product(val id:String,val slug:String,val name:String,val price:Double,val compareAt:Double,val image:String,val category:String,val availability:String)
private data class Destination(val label:String,val icon:androidx.compose.ui.graphics.vector.ImageVector)
private val destinations=listOf(Destination("Home",Icons.Rounded.Home),Destination("Shop",Icons.Rounded.Storefront),Destination("Wishlist",Icons.Rounded.FavoriteBorder),Destination("Cart",Icons.Rounded.ShoppingBag),Destination("Profile",Icons.Rounded.Person))

private suspend fun loadProducts(query:String=""):Result<List<Product>> = withContext(Dispatchers.IO) {
 runCatching {
  val encoded=java.net.URLEncoder.encode(query,"UTF-8")
  val url=URL(SITE+"/api/catalog?mode=all&q="+encoded+"&sort=newest&page=1&limit=30")
  val connection=(url.openConnection() as HttpURLConnection).apply { requestMethod="GET"; connectTimeout=12000; readTimeout=15000; setRequestProperty("Accept","application/json") }
  try {
   if(connection.responseCode !in 200..299) error("AURIX catalogue unavailable ("+connection.responseCode+").")
   val root=JSONObject(connection.inputStream.bufferedReader().use{it.readText()})
   val rows=root.optJSONArray("products") ?: JSONArray()
   buildList {
    for(i in 0 until rows.length()) {
     val p=rows.optJSONObject(i) ?: continue
     val imgs=p.optJSONArray("images"); val first=imgs?.opt(0)
     val image=when(first){is String->first;is JSONObject->first.optString("url",first.optString("image_url",""));else->p.optString("image","")}
     add(Product(p.optString("id"),p.optString("slug"),p.optString("name"),p.optDouble("price"),p.optDouble("compare_at_price"),image,p.optJSONObject("category")?.optString("name")?:"",p.optString("availability_status")))
    }
   }
  } finally { connection.disconnect() }
 }
}

@Composable private fun AurixApp(darkTheme: Boolean, onThemeChange: (Boolean) -> Unit) {
 val context = LocalContext.current
 val authRepository = remember { AuthRepository(context) }
 val apiRepository = remember { ApiRepository(authRepository) }
 var apiData by remember { mutableStateOf<JSONObject?>(null) }
 var apiError by remember { mutableStateOf<String?>(null) }
 var apiLoading by remember { mutableStateOf(false) }
 var apiRefresh by remember { mutableIntStateOf(0) }
 var signedIn by remember { mutableStateOf(authRepository.isSignedIn()) }
 var wishlistIds by remember { mutableStateOf<Set<String>>(emptySet()) }
 var pendingWishlistProduct by remember { mutableStateOf<String?>(null) }
 var selected by remember{mutableStateOf("Home")}; var search by remember{mutableStateOf("")}
 val authScope = rememberCoroutineScope()
 fun toggleWishlist(id:String) {
  if(!signedIn) { pendingWishlistProduct=id; selected="Account"; return }
  authScope.launch {
   try {
    if(id in wishlistIds) apiRepository.delete("/api/account/wishlist",JSONObject().put("product_id",id))
    else apiRepository.post("/api/account/wishlist",JSONObject().put("product_id",id))
    wishlistIds=if(id in wishlistIds) wishlistIds-id else wishlistIds+id
    apiRefresh++
   } catch(e:Exception) { apiError=e.message ?: "Unable to update wishlist." }
  }
 }
 var cart by remember{mutableStateOf(context.getSharedPreferences("aurix_cart", android.content.Context.MODE_PRIVATE).getStringSet("product_ids", emptySet())?.toSet() ?: emptySet())}
 var openedProduct by remember{mutableStateOf<Product?>(null)}
 var checkoutOpen by remember{mutableStateOf(false)}
 var checkoutError by remember{mutableStateOf<String?>(null)}
 var placingOrder by remember{mutableStateOf(false)}
 LaunchedEffect(cart) { context.getSharedPreferences("aurix_cart", android.content.Context.MODE_PRIVATE).edit().putStringSet("product_ids", cart.toSet()).apply() }
 var products by remember{mutableStateOf<List<Product>>(emptyList())}
 var loading by remember{mutableStateOf(true)}; var error by remember{mutableStateOf<String?>(null)}; var refresh by remember{mutableIntStateOf(0)}
 LaunchedEffect(search,refresh) { loading=true;error=null;loadProducts(search).onSuccess{products=it}.onFailure{error=it.message?:"Unable to load AURIX products."};loading=false }
 LaunchedEffect(selected,signedIn,apiRefresh) {
  val endpoint = when(selected) { "Wishlist" -> "/api/account/wishlist"; "Orders" -> "/api/account/orders"; "Addresses" -> "/api/account/addresses"; "Notifications" -> "/api/account/notifications"; "Account" -> "/api/account"; else -> null }
  if(endpoint != null && signedIn) {
   apiLoading=true; apiError=null
   try { apiData=apiRepository.get(endpoint) } catch(e:Exception) { apiError=e.message ?: "Unable to load this section." }
   apiLoading=false
  } else if(endpoint != null) { apiData=null }
 }
 BackHandler(enabled=openedProduct!=null || checkoutOpen || selected!="Home") { if(checkoutOpen){checkoutOpen=false;checkoutError=null} else if(openedProduct!=null){openedProduct=null} else if(selected in listOf("Orders","Addresses","Notifications","Privacy & security","Help & support","About AURIX","Settings")){selected="Profile"} else {selected="Home"} }
 Scaffold(containerColor=Ink,bottomBar={
  NavigationBar(containerColor=Panel,contentColor=Cream,tonalElevation=0.dp) {
   destinations.forEach{item->NavigationBarItem(selected=selected==item.label,onClick={selected=item.label},icon={Icon(item.icon,item.label)},label={Text(item.label,fontSize=10.sp)},colors=NavigationBarItemDefaults.colors(selectedIconColor=Gold,selectedTextColor=Gold,indicatorColor=Gold.copy(alpha=.12f),unselectedIconColor=Muted,unselectedTextColor=Muted))}
  }
 }){padding->
  Box(Modifier.fillMaxSize().background(Ink).padding(padding)) {
   if (loading && products.isEmpty()) {
    Column(Modifier.fillMaxSize().background(Ink), horizontalAlignment=Alignment.CenterHorizontally, verticalArrangement=Arrangement.Center) {
     AsyncImage(model=BRAND_LOGO, contentDescription="AURIX brand logo", modifier=Modifier.width(230.dp).height(100.dp), contentScale=ContentScale.Fit)
     Spacer(Modifier.height(28.dp)); CircularProgressIndicator(color=Gold, strokeWidth=2.dp, modifier=Modifier.size(28.dp))
     Spacer(Modifier.height(14.dp)); Text("PREPARING YOUR AURIX EXPERIENCE", color=Muted, fontSize=9.sp, letterSpacing=1.8.sp)
    }
   } else {
   Column(Modifier.fillMaxSize().background(Ink)) {
   Row(Modifier.fillMaxWidth().padding(horizontal=18.dp,vertical=12.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.SpaceBetween){
    AsyncImage(model=BRAND_LOGO,contentDescription="AURIX brand logo",modifier=Modifier.width(118.dp).height(42.dp),contentScale=ContentScale.Fit)
    BadgedBox(badge={if(cart.isNotEmpty())Badge{Text(cart.size.toString())}}){Icon(Icons.Rounded.ShoppingBag,"Shopping bag",tint=Cream,modifier=Modifier.size(26.dp).clickable{selected="Cart"})}
   }
   OutlinedTextField(value=search,onValueChange={search=it},modifier=Modifier.fillMaxWidth().padding(horizontal=18.dp),singleLine=true,placeholder={Text("Search AURIX products…",color=Muted)},leadingIcon={Icon(Icons.Rounded.Search,null,tint=Gold)},shape=RoundedCornerShape(15.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=Gold,unfocusedBorderColor=Color.White.copy(alpha=.12f),focusedTextColor=Cream,unfocusedTextColor=Cream,cursorColor=Gold))
   when(selected){
    "Home","Shop"->if(openedProduct!=null) ProductDetailScreen(openedProduct!!,wishlistIds.contains(openedProduct!!.id),{openedProduct=null},{cart=cart+openedProduct!!.id},{toggleWishlist(openedProduct!!.id)}) else StoreHome(products,loading,error,{refresh++},{id->cart=cart+id},{p->openedProduct=p},wishlistIds,{id->toggleWishlist(id)})
    "Wishlist","Orders","Addresses","Notifications","Account" -> if(!signedIn) AuthScreen { action,email,password -> val result=authRepository.authenticate(action,email,password); if(result.optBoolean("requiresEmailConfirmation")) result.optString("message") else { authRepository.saveSession(result); signedIn=true
       pendingWishlistProduct?.let { id -> authScope.launch { try { apiRepository.post("/api/account/wishlist",JSONObject().put("product_id",id)); wishlistIds=wishlistIds+id; pendingWishlistProduct=null; apiRefresh++ } catch(e:Exception) { apiError=e.message } } }
       null } } else ApiSectionScreen(selected,apiData,apiLoading,apiError,{apiRefresh++},{id->
      authScope.launch { try { apiRepository.delete("/api/account/wishlist",JSONObject().put("product_id",id)); apiRefresh++ } catch(e:Exception) { apiError=e.message } }
     },{id->
      authScope.launch { try { apiRepository.patch("/api/account/notifications",JSONObject().put("id",id)); apiRefresh++ } catch(e:Exception) { apiError=e.message } }
     },{authRepository.clearSession();signedIn=false;selected="Home"})
    "Cart"->if(checkoutOpen) CheckoutScreen(products.filter{it.id in cart},authRepository.email(),placingOrder,checkoutError,{checkoutOpen=false;checkoutError=null},{payload->
      authScope.launch {
       placingOrder=true;checkoutError=null
       try { apiRepository.post("/api/orders",payload);cart=emptySet();checkoutOpen=false;selected="Orders";apiRefresh++ }
       catch(e:Exception){checkoutError=e.message ?: "Unable to place order. Please try again."}
       finally {placingOrder=false}
      }
     }) else CartScreen(products.filter{it.id in cart},{id->cart=cart-id},{checkoutOpen=true})
    "Settings"->SettingsScreen(darkTheme, onThemeChange)
    "Privacy & security","Help & support","About AURIX"->InfoScreen(selected,{selected="Profile"})
    else->ProfileScreen(darkTheme,onThemeChange,signedIn,onOpenSettings={selected="Settings"},onOpenSection={selected=it},onOpenInfo={selected=it},onSignIn={selected="Account"},onSignOut={authRepository.clearSession();signedIn=false;selected="Profile"})
   }
   }
  }
 }
}

}

@Composable private fun StoreHome(products:List<Product>,loading:Boolean,error:String?,onRetry:()->Unit,onAdd:(String)->Unit,onOpen:(Product)->Unit,wishlistIds:Set<String>,onToggleWishlist:(String)->Unit){
 LazyColumn(contentPadding=PaddingValues(horizontal=18.dp,vertical=18.dp),verticalArrangement=Arrangement.spacedBy(18.dp)){
  item{Box(Modifier.fillMaxWidth().height(188.dp).clip(RoundedCornerShape(24.dp)).background(Brush.linearGradient(listOf(Color(0xFF332719),Panel,Color(0xFF101116)))).padding(22.dp)){
   Column(Modifier.align(Alignment.CenterStart)){Text("✦ THE AURIX EDIT",color=Gold,fontSize=10.sp,letterSpacing=2.sp);Spacer(Modifier.height(12.dp));Text("Make space for\nthe extraordinary.",color=Cream,fontSize=27.sp,lineHeight=32.sp,fontWeight=FontWeight.SemiBold);Spacer(Modifier.height(8.dp));Text("Thoughtful finds for everyday.",color=Muted,fontSize=12.sp)}
  }}
  item{Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween,verticalAlignment=Alignment.CenterVertically){Text("DISCOVER THE COLLECTION",color=Gold,fontSize=10.sp,letterSpacing=1.6.sp,fontWeight=FontWeight.Bold);Text(products.size.toString()+" items",color=Muted,fontSize=11.sp)}}
  when{
   loading->item{Box(Modifier.fillMaxWidth().padding(32.dp),contentAlignment=Alignment.Center){CircularProgressIndicator(color=Gold)}}
   error!=null->item{Column(Modifier.fillMaxWidth().padding(20.dp),horizontalAlignment=Alignment.CenterHorizontally){Text(error,color=Muted);TextButton(onClick=onRetry){Text("TRY AGAIN",color=Gold)}}}
   products.isEmpty()->item{Text("No matching products found.",color=Muted)}
   else->items(products.chunked(2)){row->Row(horizontalArrangement=Arrangement.spacedBy(12.dp)){row.forEach{p->Box(Modifier.weight(1f)){ProductCard(p,onAdd,onOpen,wishlistIds.contains(p.id)){onToggleWishlist(p.id)}}};if(row.size==1)Spacer(Modifier.weight(1f))}}
  }
 }
}
@Composable private fun ProductCard(product:Product,onAdd:(String)->Unit,onOpen:(Product)->Unit,isSaved:Boolean,onToggleWishlist:()->Unit){
 Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Panel).clickable{onOpen(product)}.padding(10.dp)){
  Box {
   AsyncImage(model=product.image.ifBlank{null},contentDescription=product.name,modifier=Modifier.fillMaxWidth().height(142.dp).clip(RoundedCornerShape(13.dp)).background(Color(0xFF242630)),contentScale=ContentScale.Crop)
   IconButton(onClick=onToggleWishlist,modifier=Modifier.align(Alignment.TopEnd).padding(4.dp).size(36.dp).background(Panel.copy(alpha=.88f),RoundedCornerShape(50))){Icon(if(isSaved)Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder,contentDescription="Toggle wishlist",tint=Gold)}
  }
  Spacer(Modifier.height(10.dp));Text(product.category.uppercase().ifBlank{"AURIX SELECT"},color=Gold,fontSize=8.sp,letterSpacing=1.sp,maxLines=1)
  Spacer(Modifier.height(4.dp));Text(product.name,color=Cream,fontWeight=FontWeight.SemiBold,fontSize=13.sp,maxLines=2,minLines=2)
  Spacer(Modifier.height(5.dp));Row(verticalAlignment=Alignment.CenterVertically){Text("₹"+product.price.toLong(),color=Cream,fontWeight=FontWeight.Bold,fontSize=14.sp);if(product.compareAt>product.price){Spacer(Modifier.width(6.dp));Text("₹"+product.compareAt.toLong(),color=Muted,fontSize=10.sp)}}
  Spacer(Modifier.height(6.dp));Button(onClick={onAdd(product.id)},enabled=product.availability !in listOf("out_of_stock","coming_soon"),modifier=Modifier.fillMaxWidth().height(36.dp),colors=ButtonDefaults.buttonColors(containerColor=Gold,contentColor=Ink),shape=RoundedCornerShape(10.dp),contentPadding=PaddingValues(0.dp)){Text(if(product.availability=="out_of_stock")"SOLD OUT" else if(product.availability=="coming_soon")"COMING SOON" else "ADD TO BAG",fontSize=9.sp,fontWeight=FontWeight.Bold)}
 }
}
@Composable private fun ProductDetailScreen(product:Product,isSaved:Boolean,onBack:()->Unit,onAdd:()->Unit,onToggleWishlist:()->Unit){
 LazyColumn(Modifier.fillMaxSize(),contentPadding=PaddingValues(18.dp),verticalArrangement=Arrangement.spacedBy(14.dp)){
  item{TextButton(onClick=onBack){Icon(Icons.Rounded.ArrowBack,null,tint=Gold);Spacer(Modifier.width(6.dp));Text("BACK TO SHOP",color=Gold)}}
  item{AsyncImage(model=product.image.ifBlank{null},contentDescription=product.name,modifier=Modifier.fillMaxWidth().height(330.dp).clip(RoundedCornerShape(22.dp)).background(Panel),contentScale=ContentScale.Fit)}
  item{Text(product.category.uppercase().ifBlank{"AURIX SELECT"},color=Gold,fontSize=10.sp,letterSpacing=1.5.sp)}
  item{Row(verticalAlignment=Alignment.CenterVertically){Text(product.name,color=MaterialTheme.colorScheme.onBackground,fontSize=24.sp,fontWeight=FontWeight.SemiBold,modifier=Modifier.weight(1f));IconButton(onClick=onToggleWishlist){Icon(if(isSaved)Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder,null,tint=Gold)}}}
  item{Row(verticalAlignment=Alignment.CenterVertically){Text("₹"+product.price.toLong(),color=MaterialTheme.colorScheme.onBackground,fontSize=21.sp,fontWeight=FontWeight.Bold);if(product.compareAt>product.price){Spacer(Modifier.width(10.dp));Text("₹"+product.compareAt.toLong(),color=Muted)}}}
  item{Text("Product information",color=Gold,fontWeight=FontWeight.SemiBold);Text("Availability: "+product.availability.replace("_"," "),color=Muted,fontSize=13.sp)}
  item{Button(onClick=onAdd,enabled=product.availability !in listOf("out_of_stock","coming_soon"),modifier=Modifier.fillMaxWidth().height(50.dp),colors=ButtonDefaults.buttonColors(containerColor=Gold,contentColor=Ink)){Text("ADD TO BAG",fontWeight=FontWeight.Bold)}}
 }
}

@Composable private fun CartScreen(items:List<Product>,onRemove:(String)->Unit,onCheckout:()->Unit){
 if(items.isEmpty())EmptyState("Your shopping bag","Your bag is waiting for something wonderful.",Icons.Rounded.ShoppingBag)
 else LazyColumn(contentPadding=PaddingValues(18.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
  items(items){p->Row(Modifier.fillMaxWidth().background(Panel,RoundedCornerShape(14.dp)).padding(12.dp),verticalAlignment=Alignment.CenterVertically){AsyncImage(p.image,p.name,Modifier.size(64.dp).clip(RoundedCornerShape(10.dp)),contentScale=ContentScale.Crop);Spacer(Modifier.width(12.dp));Column(Modifier.weight(1f)){Text(p.name,color=Cream,fontWeight=FontWeight.SemiBold);Text("₹"+p.price.toLong(),color=Gold)};TextButton(onClick={onRemove(p.id)}){Text("REMOVE",color=Muted,fontSize=10.sp)}}}
  item{val total=items.sumOf{it.price};Column(Modifier.fillMaxWidth().background(Panel,RoundedCornerShape(16.dp)).padding(16.dp)){Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){Text("Subtotal",color=Muted);Text("₹"+total.toLong(),color=Cream,fontWeight=FontWeight.Bold)};Spacer(Modifier.height(12.dp));Button(onClick=onCheckout,modifier=Modifier.fillMaxWidth().height(50.dp),colors=ButtonDefaults.buttonColors(containerColor=Gold,contentColor=Ink)){Text("PROCEED TO CHECKOUT",fontWeight=FontWeight.Bold)}}}
 }
}
@Composable private fun CheckoutScreen(items:List<Product>,email:String,placing:Boolean,error:String?,onBack:()->Unit,onPlaceOrder:(JSONObject)->Unit){
 var name by remember{mutableStateOf("")};var phone by remember{mutableStateOf("")};var line1 by remember{mutableStateOf("")};var line2 by remember{mutableStateOf("")};var city by remember{mutableStateOf("")};var state by remember{mutableStateOf("")};var pin by remember{mutableStateOf("")}
 val total=items.sumOf{it.price}
 LazyColumn(Modifier.fillMaxSize(),contentPadding=PaddingValues(18.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
  item{TextButton(onClick=onBack){Icon(Icons.Rounded.ArrowBack,null,tint=Gold);Text(" BACK TO BAG",color=Gold)};Text("DELIVERY DETAILS",color=Gold,fontSize=10.sp,letterSpacing=1.7.sp,fontWeight=FontWeight.Bold);Text("Complete your order",color=MaterialTheme.colorScheme.onBackground,fontSize=24.sp,fontWeight=FontWeight.SemiBold);Text(email,color=Muted,fontSize=12.sp)}
  item{OutlinedTextField(name,{name=it},Modifier.fillMaxWidth(),label={Text("Full name")},singleLine=true)}
  item{OutlinedTextField(phone,{phone=it},Modifier.fillMaxWidth(),label={Text("Mobile number")},singleLine=true)}
  item{OutlinedTextField(line1,{line1=it},Modifier.fillMaxWidth(),label={Text("House / street address")})}
  item{OutlinedTextField(line2,{line2=it},Modifier.fillMaxWidth(),label={Text("Area / landmark (optional)")})}
  item{OutlinedTextField(city,{city=it},Modifier.fillMaxWidth(),label={Text("City")},singleLine=true)}
  item{OutlinedTextField(state,{state=it},Modifier.fillMaxWidth(),label={Text("State")},singleLine=true)}
  item{OutlinedTextField(pin,{pin=it.filter{c->c.isDigit()}.take(6)},Modifier.fillMaxWidth(),label={Text("6-digit PIN code")},singleLine=true)}
  item{Column(Modifier.fillMaxWidth().background(Panel,RoundedCornerShape(16.dp)).padding(16.dp)){Text("Order total · ₹"+total.toLong(),color=Cream,fontWeight=FontWeight.Bold);Text("Payment method: Cash on Delivery (subject to server availability)",color=Muted,fontSize=11.sp)}}
  if(error!=null)item{Text(error,color=Color(0xFFFF8A80),fontSize=12.sp)}
  item{Button(onClick={
   val payload=JSONObject().put("customer",JSONObject().put("name",name.trim()).put("email",email).put("phone",phone.trim()))
    .put("address",JSONObject().put("line1",line1.trim()).put("line2",line2.trim()).put("city",city.trim()).put("state",state.trim()).put("postal_code",pin).put("country","India"))
    .put("items",JSONArray().apply{items.forEach{put(JSONObject().put("slug",it.slug).put("quantity",1))}})
   onPlaceOrder(payload)
  },enabled=!placing && items.isNotEmpty() && name.trim().length>=2 && phone.filter{it.isDigit()}.length>=10 && line1.trim().length>=3 && city.trim().length>=2 && state.trim().length>=2 && pin.length==6,modifier=Modifier.fillMaxWidth().height(52.dp),colors=ButtonDefaults.buttonColors(containerColor=Gold,contentColor=Ink)){
   if(placing)CircularProgressIndicator(Modifier.size(20.dp),color=Ink,strokeWidth=2.dp) else Text("PLACE ORDER · ₹"+total.toLong(),fontWeight=FontWeight.Bold)
  }}
 }
}
@Composable private fun EmptyState(title:String,message:String,icon:androidx.compose.ui.graphics.vector.ImageVector){
 Box(Modifier.fillMaxSize().padding(28.dp),contentAlignment=Alignment.Center){Column(horizontalAlignment=Alignment.CenterHorizontally){Icon(icon,null,tint=Gold,modifier=Modifier.size(44.dp));Spacer(Modifier.height(16.dp));Text(title,color=Cream,fontSize=22.sp,fontWeight=FontWeight.SemiBold);Spacer(Modifier.height(8.dp));Text(message,color=Muted,fontSize=13.sp,lineHeight=20.sp)}}
}

@Composable private fun ProfileScreen(darkTheme:Boolean,onThemeChange:(Boolean)->Unit,signedIn:Boolean,onOpenSettings:()->Unit,onOpenSection:(String)->Unit,onOpenInfo:(String)->Unit,onSignIn:()->Unit,onSignOut:()->Unit){
 LazyColumn(Modifier.fillMaxSize(),contentPadding=PaddingValues(20.dp),verticalArrangement=Arrangement.spacedBy(14.dp)){
  item{Text("YOUR AURIX ACCOUNT",color=Gold,fontSize=10.sp,letterSpacing=1.8.sp,fontWeight=FontWeight.Bold);Text("Welcome to AURIX",color=MaterialTheme.colorScheme.onBackground,fontSize=25.sp,fontWeight=FontWeight.SemiBold);Text("Manage your shopping experience and preferences.",color=Muted,fontSize=13.sp)}
  if(!signedIn)item{Button(onClick=onSignIn,modifier=Modifier.fillMaxWidth(),colors=ButtonDefaults.buttonColors(containerColor=Gold,contentColor=Ink)){Text("SIGN IN / CREATE ACCOUNT",fontWeight=FontWeight.Bold)}}
  item{SettingsRow("Appearance","Choose light or dark mode",Icons.Rounded.DarkMode,onOpenSettings)}
  item{SettingsRow("My orders","Track deliveries and view order history",Icons.Rounded.ReceiptLong,{onOpenSection("Orders")})}
  item{SettingsRow("Saved addresses","Manage your delivery addresses",Icons.Rounded.LocationOn,{onOpenSection("Addresses")})}
  item{SettingsRow("Notifications","Order and offer updates",Icons.Rounded.Notifications,{onOpenSection("Notifications")})}
  item{SettingsRow("Help & support","Get assistance with your orders",Icons.Rounded.SupportAgent,{onOpenInfo("Help & support")})}
  item{SettingsRow("Privacy & security","Account and privacy preferences",Icons.Rounded.Security,{onOpenInfo("Privacy & security")})}
  item{SettingsRow("About AURIX","App information and policies",Icons.Rounded.Info,{onOpenInfo("About AURIX")})}
  if(signedIn)item{TextButton(onClick=onSignOut){Text("SIGN OUT",color=Gold,fontWeight=FontWeight.Bold)}}
 }
}

@Composable private fun InfoScreen(section:String,onBack:()->Unit){
 val uri=LocalUriHandler.current
 LazyColumn(Modifier.fillMaxSize(),contentPadding=PaddingValues(20.dp),verticalArrangement=Arrangement.spacedBy(14.dp)){
  item{TextButton(onClick=onBack){Icon(Icons.Rounded.ArrowBack,null,tint=Gold);Text(" BACK TO PROFILE",color=Gold)};Text("AURIX INFORMATION",color=Gold,fontSize=10.sp,letterSpacing=1.8.sp,fontWeight=FontWeight.Bold);Text(section,color=MaterialTheme.colorScheme.onBackground,fontSize=25.sp,fontWeight=FontWeight.SemiBold)}
  when(section){
   "Privacy & security"->{
    item{InfoCard("Your account security","Your sign-in session is stored using Android Keystore-backed encrypted preferences. Your password is not saved by the app. Never share your password or one-time codes.")}
    item{InfoCard("Your personal information","Account, delivery and order information is used to provide shopping and support services.")}
    item{InfoAction("Read Privacy Policy","Open the AURIX privacy policy"){uri.openUri("$SITE/privacy-policy")}}
    item{InfoAction("Contact privacy support","Email the AURIX support team"){uri.openUri("mailto:rishabhgoko@gmail.com?subject=AURIX%20Privacy%20Request")}}
   }
   "Help & support"->{
    item{InfoCard("We're here to help","Get assistance with orders, delivery, account access or product questions.")}
    item{InfoAction("Help & contact page","Open AURIX support"){uri.openUri("$SITE/contact")}}
    item{InfoAction("Email support","Send a support email"){uri.openUri("mailto:rishabhgoko@gmail.com?subject=AURIX%20App%20Support")}}
   }
   else->{
    item{InfoCard("AURIX","A considered edit of fashion, technology, home and everyday essentials. Make space for the extraordinary.")}
    item{InfoAction("Visit AURIX website","Open the AURIX mobile storefront"){uri.openUri(SITE)}}
    item{InfoAction("Terms & conditions","Read AURIX terms of service"){uri.openUri("$SITE/terms")}}
   }
  }
 }
}
@Composable private fun InfoCard(title:String,body:String){
 Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface).padding(16.dp),verticalArrangement=Arrangement.spacedBy(7.dp)){Text(title,color=Gold,fontWeight=FontWeight.SemiBold);Text(body,color=MaterialTheme.colorScheme.onSurface,fontSize=13.sp,lineHeight=19.sp)}
}
@Composable private fun InfoAction(title:String,subtitle:String,onClick:()->Unit){
 Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface).clickable(onClick=onClick).padding(16.dp),verticalAlignment=Alignment.CenterVertically){Column(Modifier.weight(1f)){Text(title,color=MaterialTheme.colorScheme.onSurface,fontWeight=FontWeight.SemiBold);Text(subtitle,color=Muted,fontSize=12.sp)};Icon(Icons.Rounded.OpenInNew,null,tint=Gold)}
}

@Composable private fun ApiSectionScreen(section:String,data:JSONObject?,loading:Boolean,error:String?,onRefresh:()->Unit,onRemoveWishlist:(String)->Unit,onMarkRead:(String)->Unit,onSignOut:()->Unit){
 val key=when(section){"Wishlist"->"items";"Orders"->"orders";"Addresses"->"addresses";"Notifications"->"notifications";else->""}
 val rows=data?.optJSONArray(key) ?: JSONArray()
 LazyColumn(Modifier.fillMaxSize(),contentPadding=PaddingValues(20.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
  item{Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween,verticalAlignment=Alignment.CenterVertically){Column {Text("YOUR AURIX ACCOUNT",color=Gold,fontSize=10.sp,letterSpacing=1.8.sp,fontWeight=FontWeight.Bold);Text(section,color=MaterialTheme.colorScheme.onBackground,fontSize=25.sp,fontWeight=FontWeight.SemiBold)};TextButton(onClick=onRefresh){Text("REFRESH",color=Gold)}}}
  if(loading)item{Box(Modifier.fillMaxWidth().padding(24.dp),contentAlignment=Alignment.Center){CircularProgressIndicator(color=Gold)}}
  if(error!=null)item{Column {Text(error,color=Muted);TextButton(onClick=onRefresh){Text("TRY AGAIN",color=Gold)}}}
  if(!loading && error==null && rows.length()==0)item{EmptyState("Nothing here yet",when(section){"Wishlist"->"Save products you love and they will appear here.";"Orders"->"Your orders will appear here after checkout.";"Addresses"->"No saved delivery addresses were found.";"Notifications"->"You're all caught up.";else->"No information available."},Icons.Rounded.Info)}
  items(rows.length()){index->
   val row=rows.optJSONObject(index) ?: JSONObject()
   val product=row.optJSONObject("product")
   val title=when(section){"Wishlist"->product?.optString("name","Saved product")?:"Saved product";"Orders"->row.optString("order_number","Order");"Addresses"->row.optString("recipient_name","Delivery address");"Notifications"->row.optString("title","Notification");else->"Account"}
   val subtitle=when(section){"Wishlist"->"₹"+(product?.optDouble("price")?:0.0).toLong();"Orders"->row.optString("status","Processing")+" · "+row.optString("payment_status","");"Addresses"->row.optString("line1","")+" · "+row.optString("city","");"Notifications"->row.optString("message","");else->""}
   Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface).padding(14.dp),verticalAlignment=Alignment.CenterVertically){
    Column(Modifier.weight(1f)){Text(title,color=MaterialTheme.colorScheme.onSurface,fontWeight=FontWeight.SemiBold);Text(subtitle,color=Muted,fontSize=12.sp)}
    if(section=="Wishlist")TextButton(onClick={onRemoveWishlist(row.optString("product_id"))}){Text("REMOVE",color=Gold,fontSize=10.sp)}
    if(section=="Notifications" && row.isNull("read_at"))TextButton(onClick={onMarkRead(row.optString("id"))}){Text("MARK READ",color=Gold,fontSize=10.sp)}
   }
  }
  if(section=="Account" && data!=null)item{Column(Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surface,RoundedCornerShape(16.dp)).padding(16.dp)){Text(data.optString("email"),color=MaterialTheme.colorScheme.onSurface);Text(data.optJSONObject("profile")?.optString("full_name","")?:"",color=Muted);TextButton(onClick=onSignOut){Text("SIGN OUT",color=Gold)}}}
 }
}

@Composable private fun SettingsScreen(darkTheme:Boolean,onThemeChange:(Boolean)->Unit){
 LazyColumn(Modifier.fillMaxSize(),contentPadding=PaddingValues(20.dp),verticalArrangement=Arrangement.spacedBy(14.dp)){
  item{Text("SETTINGS",color=Gold,fontSize=10.sp,letterSpacing=1.8.sp,fontWeight=FontWeight.Bold);Text("Make it yours.",color=MaterialTheme.colorScheme.onBackground,fontSize=25.sp,fontWeight=FontWeight.SemiBold);Text("Personalise your AURIX experience.",color=Muted,fontSize=13.sp)}
  item{Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(MaterialTheme.colorScheme.surface).padding(18.dp),verticalAlignment=Alignment.CenterVertically){Icon(if(darkTheme)Icons.Rounded.DarkMode else Icons.Rounded.LightMode,null,tint=Gold,modifier=Modifier.size(28.dp));Spacer(Modifier.width(14.dp));Column(Modifier.weight(1f)){Text("Dark mode",color=MaterialTheme.colorScheme.onSurface,fontWeight=FontWeight.SemiBold);Text(if(darkTheme)"Dark charcoal & gold appearance" else "Light ivory & gold appearance",color=Muted,fontSize=12.sp)};Switch(checked=darkTheme,onCheckedChange=onThemeChange,colors=SwitchDefaults.colors(checkedThumbColor=Gold,checkedTrackColor=Gold.copy(alpha=.35f)))}}
  item{SettingsRow("Notifications","Manage order and promotional alerts",Icons.Rounded.Notifications,{})}
  item{SettingsRow("Language & region","Language, currency and region preferences",Icons.Rounded.Language,{})}
  item{SettingsRow("Privacy & security","Review account and privacy settings",Icons.Rounded.Security,{})}
  item{SettingsRow("Help & support","FAQs and customer support",Icons.Rounded.SupportAgent,{})}
  item{SettingsRow("Terms & privacy policy","Read AURIX policies",Icons.Rounded.Policy,{})}
  item{Text("Your appearance preference is saved on this device.",color=Muted,fontSize=11.sp)}
 }
}
@Composable private fun SettingsRow(title:String,subtitle:String,icon:androidx.compose.ui.graphics.vector.ImageVector,onClick:()->Unit){
 Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface).clickable(onClick=onClick).padding(16.dp),verticalAlignment=Alignment.CenterVertically){Icon(icon,null,tint=Gold,modifier=Modifier.size(25.dp));Spacer(Modifier.width(14.dp));Column(Modifier.weight(1f)){Text(title,color=MaterialTheme.colorScheme.onSurface,fontWeight=FontWeight.SemiBold);Text(subtitle,color=Muted,fontSize=11.sp)};Icon(Icons.Rounded.ChevronRight,null,tint=Muted)}
}
