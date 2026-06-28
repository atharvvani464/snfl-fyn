/** @type {import('next').NextConfig} */
const backendBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

const nextConfig = {
	async rewrites() {
		return [
			{
				source: "/api/:path*",
				destination: `${backendBaseUrl}/api/:path*`,
			},
		];
	},
};

export default nextConfig;
