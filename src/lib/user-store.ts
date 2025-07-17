import type { RegisterInput } from "./schemas";

const USERS_KEY = "loginverse_users";

const getUsers = (): RegisterInput[] => {
  if (typeof window === "undefined") {
    return [];
  }
  const usersJson = localStorage.getItem(USERS_KEY);
  try {
    if (usersJson) {
      const users = JSON.parse(usersJson);
      // Re-hydrate dates
      return users.map((user: any) => ({
        ...user,
        dob: new Date(user.dob),
      }));
    }
    return [];
  } catch (e) {
    console.error("Failed to parse users from localStorage", e);
    return [];
  }
};

export const saveUser = (newUser: RegisterInput): { success: boolean; message: string } => {
  if (typeof window === "undefined") {
    return { success: false, message: "LocalStorage is not available." };
  }
  const users = getUsers();
  const userExists = users.some((user) => user.idNumber === newUser.idNumber);

  if (userExists) {
    return { success: false, message: "User with this ID Number already exists." };
  }

  users.push(newUser);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  return { success: true, message: "Registration successful! You can now log in." };
};

export const findUserById = (idNumber: string): RegisterInput | undefined => {
  if (typeof window === "undefined") {
    return undefined;
  }
  const users = getUsers();
  return users.find((user) => user.idNumber === idNumber);
};
