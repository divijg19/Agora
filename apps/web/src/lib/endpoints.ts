import { endpoints } from "../../../../shared/endpoints";

export const urls = endpoints(process.env.NODE_ENV === "development");
