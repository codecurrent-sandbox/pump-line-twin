// One instance of the line twin (dev or prod) as a Container App.

@description('Azure region for the app.')
param location string = resourceGroup().location

@description('Name of the container app, for example plt-dev.')
param appName string

@allowed([
  'dev'
  'prod'
])
param appEnvironment string

@description('Full image reference, for example pltacr123.azurecr.io/pump-line-twin:<sha>.')
param image string

@description('Resource ID of the user-assigned identity with AcrPull.')
param pullIdentityId string

@description('Commit SHA of the build, shown in the dashboard.')
param appVersion string

@description('Name of the Container Apps environment from main.bicep.')
param environmentName string = 'plt-env'

param tags object = {
  app: 'pump-line-twin'
  purpose: 'demo'
}

resource environment 'Microsoft.App/managedEnvironments@2024-03-01' existing = {
  name: environmentName
}

resource app 'Microsoft.App/containerApps@2024-03-01' = {
  name: appName
  location: location
  tags: union(tags, { environment: appEnvironment })
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${pullIdentityId}': {}
    }
  }
  properties: {
    managedEnvironmentId: environment.id
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: true
        targetPort: 8080
        allowInsecure: false
        traffic: [
          {
            latestRevision: true
            weight: 100
          }
        ]
      }
      registries: [
        {
          server: split(image, '/')[0]
          identity: pullIdentityId
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'twin'
          image: image
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          env: [
            {
              name: 'APP_ENVIRONMENT'
              value: appEnvironment
            }
            {
              name: 'APP_VERSION'
              value: appVersion
            }
            {
              name: 'PORT'
              value: '8080'
            }
          ]
          probes: [
            {
              type: 'Liveness'
              httpGet: {
                path: '/api/health'
                port: 8080
              }
              periodSeconds: 10
            }
            {
              type: 'Readiness'
              httpGet: {
                path: '/api/health'
                port: 8080
              }
              periodSeconds: 5
            }
          ]
        }
      ]
      // The simulation state lives in memory, so exactly one replica.
      scale: {
        minReplicas: 1
        maxReplicas: 1
      }
    }
  }
}

output url string = 'https://${app.properties.configuration.ingress.fqdn}'
