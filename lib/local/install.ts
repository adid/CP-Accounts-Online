// Importing this file switches every axios instance of the app to the on-device API.
import { installLocalApi } from "./adapter";
installLocalApi();
export {};
