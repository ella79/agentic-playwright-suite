# Test execution image.
#
# The tag must track the @playwright/test version in package.json: the image
# ships browser binaries built for that exact release, and a mismatch changes
# text rendering, which silently invalidates every visual regression baseline.
FROM mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199

WORKDIR /workspace

ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
ENV CI=true

COPY package.json yarn.lock .yarnrc.yml ./
# Node.js 25 and later no longer ship Corepack, and the image runs Node.js 26
# from Playwright 1.65 on, so it is installed from npm before Yarn can be enabled.
# The image already has Yarn 1 installed globally through npm; it is removed
# first, because Corepack's own yarn shim cannot be installed over it.
RUN npm uninstall -g yarn \
 && npm install -g corepack@0.36.0 \
 && corepack enable \
 && yarn install --immutable

COPY . .

CMD ["yarn", "test:e2e"]
