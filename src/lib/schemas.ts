import { z } from "zod";

export const registerSchema = z.object({
  idNumber: z.string().min(1, { message: "ID number is required." }),
  email: z.string().email({ message: "Please enter a valid email address." }),
  dob: z.date({
    required_error: "A date of birth is required.",
    invalid_type_error: "That's not a valid date!",
  }),
  mobile: z.string().regex(/^\+?[1-9]\d{1,14}$/, {
    message: "Please enter a valid mobile number.",
  }),
  password: z
    .string()
    .min(8, { message: "Password must be at least 8 characters long." }),
});

export const loginSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email." }),
  password: z.string().min(1, { message: "Password is required." }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
