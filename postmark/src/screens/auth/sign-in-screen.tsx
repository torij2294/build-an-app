import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Text, View, Keyboard } from "react-native";
import { supabase } from "@/lib/supabase";
import { Action, Field, Sheet, ui, feedback } from "@/components/form";
import { AppIcon } from "@/components/app-icon";
import { message } from "@/context/postmark-context";
export function SignInScreen() {
  const [create, mode] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [notice, setNotice] = useState(""),
    [loading, busy] = useState(false);
  async function submit() {
    Keyboard.dismiss();
    setNotice("");
    busy(true);
    try {
      const input = { email: email.trim(), password };
      if (!input.email.includes("@") || !password)
        throw Error("Enter your email and password.");
      if (create && (!name.trim() || password.length < 6))
        throw Error(
          "Enter your name and a password of at least six characters.",
        );
      const result = create
        ? await supabase.auth.signUp({
            ...input,
            options: { data: { full_name: name.trim() } },
          })
        : await supabase.auth.signInWithPassword(input);
      if (result.error) throw result.error;
      if (!result.data.session) {
        setNotice(
          "Check your inbox for a confirmation link, then sign in here. If you already have an account, sign in below.",
        );
        mode(false);
        setPassword("");
        return;
      }
      feedback("success");
    } catch (e) {
      feedback("error");
      setNotice(message(e));
    } finally {
      busy(false);
    }
  }
  return (
    <Sheet dark>
      <StatusBar style="light" />
      <View style={{ marginTop: 38, marginBottom: 20, gap: 12 }}>
        <AppIcon name="globe" color="#d1dfef" size={45} />
        <Text
          style={{
            color: "white",
            fontSize: 54,
            letterSpacing: -2,
            fontFamily: "serif",
          }}
        >
          Postmark
        </Text>
        <Text style={[ui.body, { color: "#bfcbdb" }]}>
          Your travel journal, one stamp at a time.
        </Text>
      </View>
      <Text style={[ui.title, { color: "white", fontSize: 25 }]}>
        {create ? "Create your account" : "Sign in"}
      </Text>
      {create && (
        <Field
          dark
          label="Name"
          testID="auth-name"
          maxLength={70}
          value={name}
          onChangeText={setName}
          autoComplete="name"
        />
      )}
      <Field
        dark
        label="Email"
        testID="auth-email"
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        dark
        label="Password"
        testID="auth-password"
        autoComplete={create ? "new-password" : "current-password"}
        autoCapitalize="none"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={() => {
          if (!loading) void submit();
        }}
      />
      {!!notice && (
        <Text
          accessibilityLiveRegion="polite"
          style={[ui.body, { color: "#ffe0b8" }]}
        >
          {notice}
        </Text>
      )}
      <Action
        dark
        id="auth-submit"
        label={create ? "Create account" : "Sign in"}
        onPress={submit}
        disabled={loading}
      />
      <Action
        quiet
        dark
        id="auth-toggle"
        disabled={loading}
        label={create ? "Already a member? Sign in" : "Create an account"}
        onPress={() => {
          feedback();
          setNotice("");
          mode(!create);
        }}
      />
    </Sheet>
  );
}
