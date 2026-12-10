package com.aurix.space

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Mail
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

@Composable
internal fun AuthScreen(onAuthenticate: suspend (String,String,String)->String?) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var createAccount by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    Column(Modifier.fillMaxSize().padding(24.dp), horizontalAlignment=Alignment.CenterHorizontally, verticalArrangement=Arrangement.Center) {
        Text("YOUR AURIX ACCOUNT", color=Gold, fontSize=10.sp, letterSpacing=1.8.sp, fontWeight=FontWeight.Bold)
        Spacer(Modifier.height(12.dp))
        Text(if(createAccount) "Create your account" else "Welcome back", color=MaterialTheme.colorScheme.onBackground, fontSize=25.sp, fontWeight=FontWeight.SemiBold)
        Spacer(Modifier.height(8.dp))
        Text("Sign in to sync your wishlist and shopping details.", color=Muted, fontSize=13.sp)
        Spacer(Modifier.height(24.dp))
        OutlinedTextField(value=email,onValueChange={email=it.trim()},modifier=Modifier.fillMaxWidth(),singleLine=true,label={Text("Email address")},leadingIcon={Icon(Icons.Rounded.Mail,null,tint=Gold)},keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Email,imeAction=ImeAction.Next),shape=RoundedCornerShape(14.dp))
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(value=password,onValueChange={password=it},modifier=Modifier.fillMaxWidth(),singleLine=true,label={Text("Password")},leadingIcon={Icon(Icons.Rounded.Lock,null,tint=Gold)},keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Password,imeAction=ImeAction.Done),visualTransformation=PasswordVisualTransformation(),shape=RoundedCornerShape(14.dp))
        if(message!=null){Spacer(Modifier.height(12.dp));Text(message!!,color=Gold,fontSize=12.sp)}
        Spacer(Modifier.height(18.dp))
        Button(onClick={
            scope.launch {
                busy=true; message=null
                try { message=onAuthenticate(if(createAccount) "signup" else "login",email,password) }
                catch(e:Exception){message=e.message ?: "Unable to sign in. Please try again."}
                finally {busy=false}
            }
        },enabled=!busy && email.isNotBlank() && password.length>=8,modifier=Modifier.fillMaxWidth().height(50.dp),colors=ButtonDefaults.buttonColors(containerColor=Gold,contentColor=Color(0xFF090A0D))) {
            if(busy) CircularProgressIndicator(modifier=Modifier.size(20.dp),strokeWidth=2.dp) else Text(if(createAccount) "CREATE ACCOUNT" else "SIGN IN",fontWeight=FontWeight.Bold)
        }
        TextButton(onClick={createAccount=!createAccount;message=null}) { Text(if(createAccount) "Already have an account? Sign in" else "New to AURIX? Create an account",color=Gold) }
        Text("Your password is used only to authenticate and is never saved on this device.",color=Muted,fontSize=10.sp)
    }
}
