"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import LoginForm from "./login-form";
import RegisterForm from "./register-form";
import { UserPlus, LogIn } from "lucide-react";

export default function AuthTabs() {
  const [activeTab, setActiveTab] = useState("login");
  
  const handleSuccessRegistration = () => {
    setActiveTab("login");
  }

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full max-w-md">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="login">Login</TabsTrigger>
        <TabsTrigger value="register">Register</TabsTrigger>
      </TabsList>
      <TabsContent value="login">
        <Card className="border-2 border-transparent transition-all shadow-lg hover:shadow-primary/20">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <LogIn className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="font-headline text-2xl">Welcome Back!</CardTitle>
            <CardDescription>
              Enter your ID and password to access your account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="register">
        <Card className="border-2 border-transparent transition-all shadow-lg hover:shadow-primary/20">
          <CardHeader className="text-center">
             <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <UserPlus className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="font-headline text-2xl">Create an Account</CardTitle>
            <CardDescription>
              Fill in the details below to join the verse.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RegisterForm onSuccess={handleSuccessRegistration} />
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
