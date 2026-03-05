import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState, useRef } from "react";
import { Upload, X, Star, Zap, Crown, AlertCircle } from "lucide-react";
import { CATEGORIES, CONDITIONS, UK_COUNTIES, MAX_IMAGES_PER_AD } from "@shared/schema";

const postAdSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters").max(100),
  description: z.string().min(20, "Description must be at least 20 characters"),
  price: z.string().refine(v => !isNaN(parseFloat(v)) && parseFloat(v) >= 0, "Valid price required"),
  category: z.string().min(1, "Category required"),
  condition: z.string().min(1, "Condition required"),
  country: z.string().min(1, "Country required"),
  county: z.string().min(1, "County required"),
  city: z.string().min(1, "City/Town required"),
  promotionType: z.string().default("standard"),
});

const PROMOTION_OPTIONS = [
  {
    value: "standard",
    label: "Standard Listing",
    price: "Free",
    description: "Your ad listed in search results",
    icon: null,
    comingSoon: false,
  },
  {
    value: "featured",
    label: "Featured Listing",
    price: "£3",
    description: "Highlighted in search with a Featured badge",
    icon: Star,
    comingSoon: true,
  },
  {
    value: "homepage_boost",
    label: "Homepage Boost",
    price: "£7",
    description: "Featured on the AdPanda homepage",
    icon: Zap,
    comingSoon: true,
  },
  {
    value: "premium",
    label: "Premium Top Listing",
    price: "£12",
    description: "Top position in search + homepage feature",
    icon: Crown,
    comingSoon: true,
  },
];

export default function PostAdPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<z.infer<typeof postAdSchema>>({
    resolver: zodResolver(postAdSchema),
    defaultValues: {
      title: "",
      description: "",
      price: "",
      category: "",
      condition: "",
      country: "United Kingdom",
      county: "",
      city: "",
      promotionType: "standard",
    },
  });

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold mb-2">Sign in to post an ad</h2>
        <Button onClick={() => navigate("/login")}>Sign in</Button>
      </div>
    );
  }

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX = 800;
          let { width, height } = img;
          if (width > height && width > MAX) {
            height = (height * MAX) / width;
            width = MAX;
          } else if (height > MAX) {
            width = (width * MAX) / height;
            height = MAX;
          }
          canvas.width = width;
          canvas.height = height;
          canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.8));
        };
        img.src = e.target!.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFiles = async (files: FileList) => {
    const remaining = MAX_IMAGES_PER_AD - images.length;
    if (remaining <= 0) {
      toast({ description: `Maximum ${MAX_IMAGES_PER_AD} images allowed`, variant: "destructive" });
      return;
    }
    const toProcess = Array.from(files).slice(0, remaining);
    const compressed = await Promise.all(toProcess.map(compressImage));
    setImages(prev => [...prev, ...compressed]);
  };

  const onSubmit = async (data: z.infer<typeof postAdSchema>) => {
    const promotionType = data.promotionType;
    const isComingSoon = PROMOTION_OPTIONS.find(o => o.value === promotionType)?.comingSoon;

    setLoading(true);
    try {
      const res = await apiRequest("POST", "/api/ads", {
        ...data,
        price: parseFloat(data.price).toString(),
        images,
        promotionType: "standard",
      });
      const ad = await res.json();

      if (isComingSoon && promotionType !== "standard") {
        toast({
          description: "Ad posted! Promoted ads will be available soon.",
        });
      } else {
        toast({ description: "Ad posted successfully!" });
      }

      navigate(`/ads/${ad.id}`);
    } catch (err: any) {
      toast({ description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Post an Ad</h1>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ad Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. iPhone 15 Pro Max 256GB" {...field} data-testid="input-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe your item — condition, features, reason for selling..."
                        rows={5}
                        {...field}
                        data-testid="textarea-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price (£)</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" step="0.01" placeholder="0.00" {...field} data-testid="input-price" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="condition"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Condition</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-condition">
                            <SelectValue placeholder="Select condition" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CONDITIONS.map(c => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-category">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CATEGORIES.map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Location</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-country">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                        <SelectItem value="Ireland">Ireland</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="county"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>County</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-county">
                          <SelectValue placeholder="Select county" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {UK_COUNTIES.map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City / Town</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Manchester" {...field} data-testid="input-city" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Photos</CardTitle>
              <CardDescription>Add up to {MAX_IMAGES_PER_AD} photos</CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/30"
                }`}
                onDragOver={e => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={e => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFiles(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                data-testid="dropzone-images"
              >
                <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium">Drag & drop photos here</p>
                <p className="text-xs text-muted-foreground mt-1">or click to browse ({images.length}/{MAX_IMAGES_PER_AD})</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={e => e.target.files && handleFiles(e.target.files)}
                  data-testid="input-images"
                />
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-4">
                  {images.map((img, i) => (
                    <div key={i} className="relative aspect-square rounded-md overflow-hidden group">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      {i === 0 && (
                        <div className="absolute top-1 left-1">
                          <Badge className="text-xs px-1.5 py-0.5">Main</Badge>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setImages(prev => prev.filter((_, j) => j !== i))}
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                        data-testid={`button-remove-image-${i}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Promotion Options</CardTitle>
              <CardDescription>Boost visibility of your ad</CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="promotionType"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <RadioGroup
                        value={field.value}
                        onValueChange={field.onChange}
                        className="space-y-3"
                        data-testid="radio-promotion"
                      >
                        {PROMOTION_OPTIONS.map(opt => (
                          <div
                            key={opt.value}
                            className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                              field.value === opt.value ? "border-primary bg-primary/5" : "border-border"
                            } ${opt.comingSoon ? "opacity-70" : ""}`}
                            onClick={() => !opt.comingSoon && field.onChange(opt.value)}
                          >
                            <RadioGroupItem value={opt.value} disabled={opt.comingSoon} id={opt.value} />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                {opt.icon && <opt.icon className="w-4 h-4 text-primary" />}
                                <Label htmlFor={opt.value} className="font-medium cursor-pointer">
                                  {opt.label}
                                </Label>
                                {opt.comingSoon && (
                                  <Badge variant="secondary" className="text-xs">Coming Soon</Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{opt.description}</p>
                            </div>
                            <span className={`font-bold text-sm ${opt.comingSoon ? "text-muted-foreground" : "text-primary"}`}>
                              {opt.price}
                            </span>
                          </div>
                        ))}
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.watch("promotionType") !== "standard" && (
                <div className="mt-3 flex items-start gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-200">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <p className="text-xs">Promoted ads will be available soon. Your ad will be posted as a standard listing.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={loading}
            data-testid="button-post-ad"
          >
            {loading ? "Posting..." : "Post Ad"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
