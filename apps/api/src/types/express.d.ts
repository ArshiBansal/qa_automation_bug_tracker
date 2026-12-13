declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        role: "admin" | "member" | "viewer";
        email: string;
      };
    }
  }
}

export {};
