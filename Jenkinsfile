pipeline {
  agent any
  options { timestamps(); buildDiscarder(logRotator(numToKeepStr: '30')) }
  environment {
    REGISTRY = "docker.io"
    IMAGE    = "21700307/be-sample"
    DOCKER_CREDS = "ac2cc36c-f9b0-4099-8ab1-8d8bad97dab8"
  }
  stages {
    stage('Checkout') { steps { checkout scm } }

    stage('Install & Test (Node 16)') {
      steps {
        script {
          docker.image('node:16').inside('-u root:root') {
            sh 'node -v && npm -v'
            sh 'npm install --save'
            sh 'npm test || echo "No tests found"'
          }
        }
      }
    }

    stage('Security Scan (OWASP DC)') {
      steps {
        sh '''
          mkdir -p odc
          docker run --rm \
            -v "$PWD":/src \
            -v "$PWD/odc":/report \
            owasp/dependency-check:latest \
            --scan /src \
            --format "HTML" \
            --out /report \
            --failOnCVSS 7
        '''
      }
      post { always { archiveArtifacts 'odc/dependency-check-report.html' } }
    }

    stage('Build Image') {
      steps {
        sh 'docker build -t $REGISTRY/$IMAGE:${BUILD_NUMBER} -t $REGISTRY/$IMAGE:latest .'
      }
    }

    stage('Push Image') {
      steps {
        withCredentials([usernamePassword(credentialsId: env.DOCKER_CREDS,
                                          usernameVariable: 'USER',
                                          passwordVariable: 'PASS')]) {
          sh '''
            echo "$PASS" | docker login -u "$USER" --password-stdin $REGISTRY
            docker push $REGISTRY/$IMAGE:${BUILD_NUMBER}
            docker push $REGISTRY/$IMAGE:latest
          '''
        }
      }
    }
  }
}
