"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ParticleBackground from "@/components/ui/ParticleBackground";
import { Logo } from "@/components/ui/Logo";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (response.redirected) {
        window.location.href = response.url;
        return;
      }
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Login failed');
      }

      // The login API will handle the redirect to /login/login-info
    } catch (error) {
      if (!(error instanceof Error && error.message === 'Invalid credentials')) {
        console.error('Login error:', error);
      }
      setError(error instanceof Error ? error.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <ParticleBackground />
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-sm relative overflow-hidden backdrop-blur-sm bg-white/80 dark:bg-gray-950/80">
          <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 rounded-t-lg" />
          <CardHeader className="space-y-2 text-center pb-6 pt-8">
            <div className="flex justify-center mb-6">
              <Logo width={120} height={40} />
            </div>
            <CardTitle className="text-2xl font-bold">Sign In</CardTitle>
            <CardDescription>
              Enter your credentials to access your account
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4 pt-4">
              {error && (
                <div className="p-3 text-sm text-red-500 bg-red-100 dark:bg-red-900/30 rounded-md">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  required
                  value={email ?? ""}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Enter your password"
                  required
                  value={password ?? ""}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button 
                type="submit" 
                className="w-full"
                disabled={isLoading}
              >
                Sign In
              </Button>
              <div className="text-sm text-center space-y-2">
                <Link 
                  href="/login/forgot-password"
                  className="text-primary hover:underline block"
                >
                  Forgot password?
                </Link>
                <div>
                  Don't have an account?{" "}
                  <Link 
                    href="/login/register"
                    className="text-primary hover:underline"
                  >
                    Register
                  </Link>
                </div>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>
    </>
  );
} 