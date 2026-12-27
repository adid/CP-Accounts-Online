"use client";

import React, { useState, useEffect } from "react";
import LayoutWrapper from "@/components/LayoutWrapper";
import axios from "@/lib/axios";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  User,
  Building2,
  Lock,
  CreditCard,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useAuthContext } from "@/context/AuthProvider";

interface UserProfile {
  id: number;
  username: string;
  phone: string;
  email: string;
  role: string;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_branch: string | null;
}

interface CompanyInfo {
  id: number;
  owner_name: string;
  business_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  current_cash_balance: number;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_branch: string | null;
  additional_info: string | null;
}

export default function ProfilePage() {
  const { user: authUser } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [canEditCompany, setCanEditCompany] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [company, setCompany] = useState<CompanyInfo | null>(null);

  const [profileForm, setProfileForm] = useState({
    username: "",
    phone: "",
    email: "",
    bank_name: "",
    bank_account_number: "",
    bank_branch: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });

  const [companyForm, setCompanyForm] = useState({
    owner_name: "",
    business_name: "",
    phone: "",
    email: "",
    address: "",
    bank_name: "",
    bank_account_number: "",
    bank_branch: "",
    additional_info: "",
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await axios.get("/profile");
      setProfile(response.data.user);
      setCanEditCompany(response.data.can_edit_company);

      setProfileForm({
        username: response.data.user.username || "",
        phone: response.data.user.phone || "",
        email: response.data.user.email || "",
        bank_name: response.data.user.bank_name || "",
        bank_account_number: response.data.user.bank_account_number || "",
        bank_branch: response.data.user.bank_branch || "",
      });

      if (response.data.can_edit_company) {
        await fetchCompanyInfo();
      }
    } catch (err: any) {
      console.error("Failed to fetch profile:", err);
      setError("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanyInfo = async () => {
    try {
      const response = await axios.get("/profile/company");
      setCompany(response.data);

      setCompanyForm({
        owner_name: response.data.owner_name || "",
        business_name: response.data.business_name || "",
        phone: response.data.phone || "",
        email: response.data.email || "",
        address: response.data.address || "",
        bank_name: response.data.bank_name || "",
        bank_account_number: response.data.bank_account_number || "",
        bank_branch: response.data.bank_branch || "",
        additional_info: response.data.additional_info || "",
      });
    } catch (err: any) {
      console.error("Failed to fetch company info:", err);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await axios.put("/profile", profileForm);
      setProfile(response.data.user);
      setSuccess("Profile updated successfully!");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await axios.post("/profile/password", passwordForm);
      setSuccess("Password updated successfully!");
      setPasswordForm({
        current_password: "",
        new_password: "",
        new_password_confirmation: "",
      });
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update password");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await axios.put("/profile/company", companyForm);
      setCompany(response.data.data);
      setSuccess("Company information updated successfully!");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update company info");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </LayoutWrapper>
    );
  }

  return (
    <LayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Profile Settings
          </h1>
          <p className="text-slate-600 mt-1">
            Manage your account and company information
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <span className="text-red-800">{error}</span>
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <span className="text-green-800">{success}</span>
          </div>
        )}

        <Tabs defaultValue="personal" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="personal">Personal Info</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            {canEditCompany && (
              <TabsTrigger value="company">Company</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="personal">
            <Card className="p-6">
              <form onSubmit={handleUpdateProfile} className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <User className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-semibold">
                    Personal Information
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="username">Username *</Label>
                    <Input
                      id="username"
                      value={profileForm.username}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          username: e.target.value,
                        })
                      }
                      required
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="role">Role</Label>
                    <Input
                      id="role"
                      value={profile?.role || ""}
                      disabled
                      className="mt-1 bg-slate-100"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={profileForm.phone}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          phone: e.target.value,
                        })
                      }
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profileForm.email}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          email: e.target.value,
                        })
                      }
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="border-t pt-6">
                  <div className="flex items-center gap-3 mb-4">
                    <CreditCard className="h-5 w-5 text-green-600" />
                    <h3 className="text-lg font-semibold">
                      Bank Details (Optional)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="bank_name">Bank Name</Label>
                      <Input
                        id="bank_name"
                        value={profileForm.bank_name}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            bank_name: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label htmlFor="bank_account_number">
                        Account Number
                      </Label>
                      <Input
                        id="bank_account_number"
                        value={profileForm.bank_account_number}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            bank_account_number: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label htmlFor="bank_branch">Branch</Label>
                      <Input
                        id="bank_branch"
                        value={profileForm.bank_branch}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            bank_branch: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </div>
              </form>
            </Card>
          </TabsContent>

          <TabsContent value="security">
            <Card className="p-6">
              <form onSubmit={handleUpdatePassword} className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <Lock className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-semibold">Change Password</h2>
                </div>

                <div className="space-y-4 max-w-md">
                  <div>
                    <Label htmlFor="current_password">Current Password *</Label>
                    <Input
                      id="current_password"
                      type="password"
                      value={passwordForm.current_password}
                      onChange={(e) =>
                        setPasswordForm({
                          ...passwordForm,
                          current_password: e.target.value,
                        })
                      }
                      required
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="new_password">New Password *</Label>
                    <Input
                      id="new_password"
                      type="password"
                      value={passwordForm.new_password}
                      onChange={(e) =>
                        setPasswordForm({
                          ...passwordForm,
                          new_password: e.target.value,
                        })
                      }
                      required
                      minLength={8}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="new_password_confirmation">
                      Confirm New Password *
                    </Label>
                    <Input
                      id="new_password_confirmation"
                      type="password"
                      value={passwordForm.new_password_confirmation}
                      onChange={(e) =>
                        setPasswordForm({
                          ...passwordForm,
                          new_password_confirmation: e.target.value,
                        })
                      }
                      required
                      minLength={8}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Lock className="h-4 w-4 mr-2" />
                    )}
                    Update Password
                  </Button>
                </div>
              </form>
            </Card>
          </TabsContent>

          {canEditCompany && (
            <TabsContent value="company">
              <Card className="p-6">
                <form onSubmit={handleUpdateCompany} className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <Building2 className="h-6 w-6 text-blue-600" />
                    <h2 className="text-xl font-semibold">
                      Company Information
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="owner_name">Owner Name</Label>
                      <Input
                        id="owner_name"
                        value={companyForm.owner_name}
                        onChange={(e) =>
                          setCompanyForm({
                            ...companyForm,
                            owner_name: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label htmlFor="business_name">Business Name</Label>
                      <Input
                        id="business_name"
                        value={companyForm.business_name}
                        onChange={(e) =>
                          setCompanyForm({
                            ...companyForm,
                            business_name: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label htmlFor="company_phone">Phone</Label>
                      <Input
                        id="company_phone"
                        value={companyForm.phone}
                        onChange={(e) =>
                          setCompanyForm({
                            ...companyForm,
                            phone: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label htmlFor="company_email">Email</Label>
                      <Input
                        id="company_email"
                        type="email"
                        value={companyForm.email}
                        onChange={(e) =>
                          setCompanyForm({
                            ...companyForm,
                            email: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <Label htmlFor="address">Address</Label>
                      <Input
                        id="address"
                        value={companyForm.address}
                        onChange={(e) =>
                          setCompanyForm({
                            ...companyForm,
                            address: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <div className="border-t pt-6">
                    <div className="flex items-center gap-3 mb-4">
                      <CreditCard className="h-5 w-5 text-green-600" />
                      <h3 className="text-lg font-semibold">
                        Company Bank Details
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="company_bank_name">Bank Name</Label>
                        <Input
                          id="company_bank_name"
                          value={companyForm.bank_name}
                          onChange={(e) =>
                            setCompanyForm({
                              ...companyForm,
                              bank_name: e.target.value,
                            })
                          }
                          className="mt-1"
                        />
                      </div>

                      <div>
                        <Label htmlFor="company_bank_account">
                          Account Number
                        </Label>
                        <Input
                          id="company_bank_account"
                          value={companyForm.bank_account_number}
                          onChange={(e) =>
                            setCompanyForm({
                              ...companyForm,
                              bank_account_number: e.target.value,
                            })
                          }
                          className="mt-1"
                        />
                      </div>

                      <div>
                        <Label htmlFor="company_bank_branch">Branch</Label>
                        <Input
                          id="company_bank_branch"
                          value={companyForm.bank_branch}
                          onChange={(e) =>
                            setCompanyForm({
                              ...companyForm,
                              bank_branch: e.target.value,
                            })
                          }
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="additional_info">
                      Additional Information
                    </Label>
                    <textarea
                      id="additional_info"
                      value={companyForm.additional_info}
                      onChange={(e) =>
                        setCompanyForm({
                          ...companyForm,
                          additional_info: e.target.value,
                        })
                      }
                      rows={3}
                      className="w-full mt-1 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={saving}>
                      {saving ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save Company Info
                    </Button>
                  </div>
                </form>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </LayoutWrapper>
  );
}
