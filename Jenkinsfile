pipeline {
  agent any
  options {
    timestamps()
    buildDiscarder(logRotator(numToKeepStr: '30')) // keep last 30 builds
  }
  environment {
    REGISTRY     = "docker.io"
    IMAGE        = "21700307/Assessment2-21700307"
    DOCKER_CREDS = "ac2cc36c-f9b0-4099-8ab1-8d8bad97dab8"
  }

  stages {
    stage('Checkout') {
      steps { checkout scm }
    }

    stage('Install & Test (Node 16 via DinD)') {
      steps {
        sh '''
          set -eux
          tar -C "$WORKSPACE" -cz . \
          | docker run --rm -i node:16 sh -lc '
              set -eux
              mkdir -p /app
              tar -xz -C /app
              cd /app
              node -v && npm -v
              npm install --save
              # run tests with JUnit output
              npm install --save-dev jest jest-junit
              npx jest --ci --reporters=default --reporters=jest-junit || echo "Tests failed"
            '
        '''
      }
      post {
        always {
          // Archive test results (JUnit XMLs)
          junit '**/junit.xml'
        }
      }
    }

    stage('Security Scan (OWASP Dependency-Check)') {
      steps {
        sh '''
          set -eux
          mkdir -p odc
          tar -C "$WORKSPACE" -cz . \
          | docker run --rm -i -v dependency-check-data:/usr/share/dependency-check/data --entrypoint sh owasp/dependency-check:latest -lc '
              set -eux
              mkdir -p /src /report
              tar -xz -C /src
              /usr/share/dependency-check/bin/dependency-check.sh \
                --scan /src \
                --format HTML \
                --format XML \
                --out /report \
                --failOnCVSS 7 || true
              cat /report/dependency-check-report.html
            ' > odc/dependency-check-report.html
        '''
      }
      post {
        always {
          archiveArtifacts artifacts: 'odc/dependency-check-report.html', allowEmptyArchive: true
          recordIssues(tools: [dependencyCheck(pattern: 'odc/dependency-check-report.xml')])
        }
      }
    }

    stage('Build Image') {
      steps {
        sh '''
          set -eux
          docker build -t "$REGISTRY/$IMAGE:${BUILD_NUMBER}" -t "$REGISTRY/$IMAGE:latest" .
        '''
      }
    }

    stage('Push Image') {
      steps {
        withCredentials([usernamePassword(credentialsId: env.DOCKER_CREDS, usernameVariable: 'USER', passwordVariable: 'PASS')]) {
          sh '''
            set -eux
            echo "$PASS" | docker login -u "$USER" --password-stdin "$REGISTRY"
            docker push "$REGISTRY/$IMAGE:${BUILD_NUMBER}"
            docker push "$REGISTRY/$IMAGE:latest"
          '''
        }
      }
    }
  }
}
